"""Dialog session store — mempertahankan konteks percakapan per nomor WhatsApp.

State machine sesi:
    idle → drafting (param mulai terkumpul) → order_created (order dibuat)
    ("Pesan lagi" dengan produk berbeda saat order_created → sesi mulai
    bersih → order kedua bisa dibuat; order lama tetap utuh.)

Aturan yang ditegakkan di sini (bukan digantungkan ke LLM), sesuai PRD/SRS:
  - Parameter wajib: produk, ukuran+jumlah, jumlah warna, tipe cetak, deadline
    (FR-04/FR-05). File desain juga WAJIB di jalur bot — KECUALI pelanggan
    eksplisit minta menyusul (flag `design_deferred`, blueprint desain §0.2).
    Jalur admin manual tidak terpengaruh (bebas tanpa desain).
  - Order final dibuat sistem (status `new`, is_seen=False) begitu parameter
    lengkap — dengan estimasi selesai dari kapasitas + antrean (FR-07).
  - Harga/ringkasan final dibangun sistem dari pricing engine, bukan teks LLM.

Sesi disimpan di koleksi `chat_sessions` dan dilupakan otomatis (TTL) setelah
CHAT_SESSION_TTL detik tanpa aktivitas.
"""

import json
from datetime import date, datetime
from typing import List, Optional

from app.db import CHAT_SESSION_TTL, get_collection
from app.llm import process_message
from app.models import DesignFile, QuoteLineIn, SessionParams
from app.orders import create_order_document, load_products

# Parameter wajib sebelum order bisa dibuat (FR-04.1). File desain juga wajib
# di jalur bot (kecuali eksplisit "menyusul") — lihat _missing().
REQUIRED_PARAMS = ("product_sku", "sizes", "color_count", "print_type", "deadline", "customer_name")

PARAM_LABELS = {
    "customer_name": "nama pemesan (pesanan atas nama siapa)",
    "product_sku": "jenis produknya (mis. kaos combed 30s)",
    "sizes": "ukuran & jumlah per ukuran",
    "color_count": "jumlah warna cetak",
    "print_type": "tipe cetak (rubber/dtg/bordir)",
    "deadline": "tanggal target selesai",
    "file_desain": "file desain (gambar/PDF dikirim di chat ini)",
}

DESIGN_NOTE = (
    "(File desain WAJIB dikirim di chat ini agar pesanan bisa diproses — "
    "kalau belum siap, katakan 'desainnya menyusul' supaya pesanan tetap tercatat.)"
)


# ---------------------------------------------------------------
# Akses sesi
# ---------------------------------------------------------------
def _new_session(wa_phone: str) -> dict:
    now = datetime.utcnow()
    return {
        "wa_phone": wa_phone,
        "state": "idle",
        "params": SessionParams().model_dump(),
        "design_files": [],
        "last_order_no": None,
        "created_at": now,
        "updated_at": now,
    }


def get_session(wa_phone: str) -> Optional[dict]:
    return get_collection("chat_sessions").find_one({"wa_phone": wa_phone})


def reset_session(wa_phone: str) -> bool:
    """Hapus sesi (mulai percakapan baru). Return True bila ada yang dihapus."""
    res = get_collection("chat_sessions").delete_one({"wa_phone": wa_phone})
    return res.deleted_count > 0


def _save_session(doc: dict) -> None:
    doc["updated_at"] = datetime.utcnow()
    get_collection("chat_sessions").update_one(
        {"wa_phone": doc["wa_phone"]}, {"$set": doc}, upsert=True
    )


# ---------------------------------------------------------------
# Parameter helpers
# ---------------------------------------------------------------
def _missing(params: SessionParams, design_files: Optional[list] = None) -> List[str]:
    """Parameter wajib yang belum terkumpul.

    `design_files` = daftar file desain di LEVEL SESI (bukan params). File
    desain wajib di jalur bot — kecuali pelanggan eksplisit minta menyusul
    (`params.design_deferred` True; hanya file masuk yang meng-clear, §0.2).
    """
    missing = []
    if not params.customer_name:
        missing.append("customer_name")
    if not params.product_sku:
        missing.append("product_sku")
    if not params.sizes or sum(params.sizes.values()) <= 0:
        missing.append("sizes")
    if not params.color_count or params.color_count <= 0:
        missing.append("color_count")
    if not params.print_type:
        missing.append("print_type")
    if not params.deadline:
        missing.append("deadline")
    if not design_files and params.design_deferred is not True:
        missing.append("file_desain")
    return missing


def _merge(params: SessionParams, extracted: dict) -> SessionParams:
    """Gabungkan hasil ekstraksi LLM ke parameter tersimpan.

    Hanya nilai yang benar-benar valid yang menimpa nilai lama.
    """
    if not isinstance(extracted, dict):
        return params

    cn = extracted.get("customer_name")
    if isinstance(cn, str) and cn.strip() not in ("", "null", "none"):
        params.customer_name = cn.strip()[:60]  # nama wajar, cegah cerita panjang

    sku = extracted.get("product_sku")
    if isinstance(sku, str) and sku.strip() not in ("", "null", "none"):
        params.product_sku = sku.strip()

    sizes = extracted.get("sizes")
    if isinstance(sizes, dict) and sizes:
        for k, v in sizes.items():
            try:
                qty = int(v)
            except (TypeError, ValueError):
                continue
            if qty > 0:
                params.sizes[str(k).upper()] = qty

    cc = extracted.get("color_count")
    if isinstance(cc, int) and cc > 0:
        params.color_count = cc

    pt = extracted.get("print_type")
    if isinstance(pt, str) and pt.strip().lower() not in ("", "null", "none"):
        params.print_type = pt.strip().lower()

    dl = extracted.get("deadline")
    if isinstance(dl, str) and dl.strip()[:10] not in ("", "null", "none"):
        kandidat = dl.strip()[:10]
        try:
            date.fromisoformat(kandidat)  # wajib YYYY-MM-DD valid (anti tanggal karangan LLM)
            params.deadline = kandidat
        except ValueError:
            pass  # format tak dikenal → dianggap belum diisi; bot menanyakan ulang

    dn = extracted.get("design_notes")
    if isinstance(dn, str) and dn.strip() not in ("", "null", "none"):
        params.design_notes = dn.strip()

    # design_deferred STICKY: hanya bisa ter-set True (dari pernyataan eksplisit
    # pelanggan); False dari LLM TIDAK menghapus True. Satu-satunya yang
    # meng-clear = file desain benar-benar masuk (attach_design).
    if extracted.get("design_deferred") is True:
        params.design_deferred = True

    return params


def _sku_exists(sku: str) -> bool:
    return sku in load_products()


def _wants_new_order(extracted: dict, current_sku: Optional[str]) -> bool:
    """Deteksi "pesan lagi" dengan konteks baru: produk berbeda dari sesi.

    Dipakai hanya saat state `order_created`. Sinyal yang dipakai = produk
    katalog yang BERBEDA dari yang tersimpan — pesan lanjutan order lama
    (mis. "iya kak, M 10") tidak akan salah memicu reset.
    """
    if not isinstance(extracted, dict):
        return False
    sku = extracted.get("product_sku")
    if not isinstance(sku, str) or not sku.strip():
        return False
    sku = sku.strip()
    if current_sku and sku.lower() == str(current_sku).lower():
        return False
    return _sku_exists(sku)


def _lead_days(deadline: Optional[str]) -> Optional[int]:
    """Deadline (YYYY-MM-DD) → selisih hari dari hari ini (untuk express fee)."""
    if not deadline:
        return None
    try:
        d = date.fromisoformat(deadline[:10])
    except ValueError:
        return None
    return max((d - date.today()).days, 0)


def _rupiah(n: int) -> str:
    return f"Rp{n:,}".replace(",", ".")


def _public_order(doc: Optional[dict]) -> Optional[dict]:
    """Salinan dokumen order tanpa field internal (_id) agar JSON-safe."""
    if not doc:
        return doc
    d = dict(doc)
    d.pop("_id", None)
    return d


def _summary_reply(order_doc: dict) -> str:
    """Ringkasan final dibangun sistem dari dokumen order (bukan dari LLM)."""
    lines = ["Pesanan Anda sudah tercatat ✅", f"Nomor order: *{order_doc['order_no']}*"]
    for it in order_doc.get("items", []):
        sizes = ", ".join(f"{k}:{v}" for k, v in (it.get("size_breakdown") or {}).items())
        lines.append(
            f"• {it['product_name']} ({str(it['print_type']).upper()}, "
            f"{it['color_count']} warna, {sizes}) — {_rupiah(it['line_total'])}"
        )
    lines.append(f"Total: *{_rupiah(order_doc['total_amount'])}*")
    # Status desain level order (blueprint desain §1)
    n_files = len(order_doc.get("design_files") or [])
    if n_files:
        lines.append(f"Desain: {n_files} file diterima ✅")
    elif order_doc.get("design_deferred"):
        lines.append(
            "Desain: belum diterima (menyusul) — produksi menunggu file desain Anda"
        )
    if order_doc.get("target_deadline"):
        lines.append(f"Target selesai: {order_doc['target_deadline']}")
    if order_doc.get("estimated_finish"):
        lines.append(f"Estimasi selesai produksi: *{order_doc['estimated_finish']}*")
    # FR-07.2: deadline tidak realistis → tawarkan estimasi realistis
    if order_doc.get("deadline_feasible") is False:
        lines.append(
            "⚠️ Mohon diingat: target deadline Anda lebih cepat dari estimasi "
            "antrean produksi kami. Admin akan konfirmasi kemampuannya ya."
        )
    lines.append(
        "Pesanan sudah masuk ke admin untuk ACC. "
        "Kami kabari progresnya ya, terima kasih! 🙏"
    )
    return "\n".join(lines)


def _context_text(
    state: str,
    params: SessionParams,
    missing: List[str],
    last_order_no: Optional[str],
    n_design_files: int = 0,
) -> str:
    """Konteks sesi untuk system prompt LLM."""
    # Status desain sesi agar bot tidak menanya ulang bila file sudah masuk,
    # dan tahu bila pelanggan sudah minta menyusul (blueprint desain §1).
    if n_design_files > 0:
        desain = f"{n_design_files} file desain sudah diterima di sesi ini"
    elif params.design_deferred:
        desain = "pelanggan eksplisit minta desain MENYUSUL (belum ada file)"
    else:
        desain = "belum ada file desain"
    return json.dumps(
        {
            "state": state,
            "parameter_tersimpan": params.model_dump(),
            "status_desain": desain,
            "parameter_masih_kurang": [PARAM_LABELS.get(m, m) for m in missing],
            "order_terakhir": last_order_no,
        },
        ensure_ascii=False,
        default=str,
    )


# ---------------------------------------------------------------
# Finalisasi order
# ---------------------------------------------------------------
def _try_finalize(session: dict) -> Optional[dict]:
    """Bila parameter wajib lengkap → buat order & update sesi.

    Return dokumen order, atau None bila syarat belum terpenuhi.
    """
    if session.get("state") == "order_created":
        return None  # order sudah pernah dibuat untuk sesi ini

    params = SessionParams(**session.get("params", {}))
    design_files = [DesignFile(**d) for d in session.get("design_files", [])]
    if _missing(params, session.get("design_files")):
        return None

    order_doc = create_order_document(
        customer_wa=session["wa_phone"],
        customer_name=params.customer_name or "",
        lines=[
            QuoteLineIn(
                product_id=params.product_sku,
                size_breakdown=params.sizes,
                color_count=params.color_count or 1,
                print_type=params.print_type or "rubber",
            )
        ],
        lead_days=_lead_days(params.deadline),
        design_files=design_files,
        design_notes=params.design_notes or "",
        design_deferred=params.design_deferred,  # True = menyusul (eksplisit)
        target_deadline=params.deadline,
        start_status="new",
    )
    session["state"] = "order_created"
    session["last_order_no"] = order_doc["order_no"]
    return order_doc


# ---------------------------------------------------------------
# Titik masuk utama: satu pesan masuk
# ---------------------------------------------------------------
def handle_message(text: str, wa_phone: Optional[str]) -> dict:
    """Proses satu pesan WhatsApp → update sesi → balasan + state terkini."""
    if not wa_phone:
        # Tanpa identitas pengirim → stateless (kompatibilitas perilaku lama).
        result = process_message(text)
        result["state"] = None
        return result

    session = get_session(wa_phone) or _new_session(wa_phone)
    params = SessionParams(**session.get("params", {}))
    pre_missing = _missing(params, session.get("design_files"))

    result = process_message(
        text,
        context=_context_text(
            session["state"], params, pre_missing, session.get("last_order_no"),
            n_design_files=len(session.get("design_files") or []),
        ),
    )
    intent = result.get("intent")

    if intent != "escalate":
        extracted = result.get("order") or {}

        # "Pesan lagi" dengan konteks berbeda: sesi yang sudah order_created
        # + LLM mengekstrak produk katalog yang berbeda → mulai sesi bersih
        # agar order kedua bisa dibuat tanpa params lama tercampur.
        # (Order lama tetap utuh di koleksi `orders`.)
        if (
            session["state"] == "order_created"
            and _wants_new_order(extracted, params.product_sku)
        ):
            session = _new_session(wa_phone)
            params = SessionParams()

        params = _merge(params, extracted)

        # Validasi sku terhadap katalog — jangan biarkan LLM mengarang produk.
        if params.product_sku and not _sku_exists(params.product_sku):
            params.product_sku = None
            params.product_name = None
            result["reply"] = (
                "Maaf, produk itu tidak ada di katalog kami. "
                "Silakan pilih dari katalog atau sebutkan nama produknya, ya. 🙂"
            )

        session["params"] = params.model_dump()
        missing = _missing(params, session.get("design_files"))

        if intent == "ordering" and session["state"] == "idle":
            session["state"] = "drafting"  # param mulai terkumpul

        if intent == "ordering":
            order_doc = _try_finalize(session)
            if order_doc:
                result["reply"] = _summary_reply(order_doc)
                result["order_no"] = order_doc["order_no"]

    # Nilai balikan bersih: parameter tersimpan adalah sumber kebenaran.
    result["order"] = params.model_dump()
    result["state"] = session["state"]
    result["missing_params"] = [
        PARAM_LABELS.get(m, m) for m in _missing(params)
    ]
    _save_session(session)
    return result


# ---------------------------------------------------------------
# File desain masuk (media dari WAHA via n8n) — WAJIB di jalur bot,
# kecuali eksplisit menyusul (blueprint desain §0.1–0.2)
# ---------------------------------------------------------------
def attach_design(wa_phone: str, design: DesignFile) -> dict:
    """Simpan file desain ke sesi; finalisasi order bila parameter sudah lengkap.

    File yang benar-benar masuk adalah SATU-SATUNYA yang meng-clear
    `design_deferred` (bukan pesan LLM, bukan pesan biasa — blueprint §1).
    """
    session = get_session(wa_phone) or _new_session(wa_phone)
    session.setdefault("design_files", []).append(design.model_dump())

    params = SessionParams(**session.get("params", {}))
    if params.design_deferred:  # file masuk → flag menyusul jelas sudah tidak relevan
        params.design_deferred = False
        session["params"] = params.model_dump()

    order_doc = _try_finalize(session)

    # Sesi sudah final (order dibuat) → desain tambahan ikutkan ke order.
    if not order_doc and session["state"] == "order_created" and session.get("last_order_no"):
        get_collection("orders").update_one(
            {"order_no": session["last_order_no"]},
            {"$push": {"design_files": design.model_dump()},
             "$set": {"updated_at": datetime.utcnow(),
                      "design_deferred": False}},  # file menyusul sudah datang
        )

    missing = _missing(params, session.get("design_files"))
    if order_doc:
        reply = _summary_reply(order_doc)
    elif missing:
        reply = (
            "File desain sudah kami terima, terima kasih! 🙏\n"
            "Supaya pesanan bisa dibuat, mohon lengkapi dulu: "
            + "; ".join(PARAM_LABELS.get(m, m) for m in missing) + "."
        )
    else:
        reply = "File desain sudah kami terima, terima kasih! 🙏"

    _save_session(session)
    return {
        "state": session["state"],
        "design_file": design.model_dump(),
        "order_no": order_doc["order_no"] if order_doc else None,
        "order": _public_order(order_doc),
        "reply": reply,
        "missing_params": [PARAM_LABELS.get(m, m) for m in missing],
    }
