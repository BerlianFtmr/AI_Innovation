"""REST API — Asisten WhatsApp UMKM Sablon/Konveksi (sesuai PRD/SRS terbaru).

Endpoint utama:
  - Katalog & aturan harga      : /api/products, /api/pricing-rules
  - Quote (kalkulasi harga)     : POST /api/quote
  - Order (create/read/status)  : /api/orders (+ seen)
  - Nota publik (token UUID)    : GET /api/pay/{token}
  - Gateway bayar simulasi      : POST /api/pay/{token}/callback (webhook-style)
  - Pembayaran (FR-11/FR-14)    : /api/orders/{no}/payment[/proof] (override manual)
  - Proses pesan (bot)          : POST /api/messages
"""

import uuid
from datetime import datetime
from typing import List, Literal, Optional

from bson import ObjectId
from fastapi import APIRouter, HTTPException, Query, status as http_status
from pydantic import BaseModel

from app import notify
from app import dialog
from app.config import settings
from app.db import get_collection
from app.models import (
    DesignFile,
    OrderStatus,
    PricingRule,
    Product,
    QuoteRequest,
    QuoteOut,
)
from app.orders import CreateOrderBody, create_order_document, load_products, load_rules
from app.pricing import compute_quote

router = APIRouter(prefix="/api")

VALID_STATUSES = set(OrderStatus.__args__)

# Nilai status pembayaran lama yang tetap dianggap LUNAS (backward-compat baca:
# dokumen Mongo lama menyimpan "confirmed" sebelum migrasi ke pending|paid).
_PAID_LEGACY = {"paid", "confirmed"}


# ---------------------------------------------------------------
# Helper
# ---------------------------------------------------------------
def _serialize(doc: dict) -> dict:
    """Ubah ObjectId menjadi string agar JSON-safe."""
    if "_id" in doc:
        doc["_id"] = str(doc["_id"])
    return doc


def _normalize_payment(payments: Optional[dict]) -> dict:
    """Normalisasi dokumen `payments` dari Mongo ke skema baru (pending|paid).

    Dokumen lama: status "confirmed" → "paid", paid_via kosong → "manual"
    (satu-satunya jalur konfirmasi lama adalah override owner).
    """
    pay = dict(payments or {})
    if pay.get("status") in _PAID_LEGACY and not pay.get("paid_via"):
        pay["paid_via"] = "manual"
    if pay.get("status") in _PAID_LEGACY:
        pay["status"] = "paid"
    elif pay.get("status") not in ("pending", "paid"):
        pay["status"] = "pending"
    return pay


def _qris_payload(order_no: str, total: int) -> str:
    """Payload string QRIS simulasi — dirender client-side di FE (lib qrcode).

    Format identik dengan payload nota lama (lib/nota.ts FE) agar QR yang
    tampil konsisten antara admin preview lama dan halaman bayar baru.
    """
    return f"QRIS-SIMULASI|SABLONKU|{order_no}|NOMINAL:{int(total)}|LUNAS-TANPA-DP"


def _nota_base_url() -> str:
    """Base URL publik halaman nota (domain tunnel FE) — dipakai bot saat ACC."""
    base = (settings.public_base_url or "").strip().rstrip("/")
    if base:
        return base
    # Fallback pengembangan lokal (FE berjalan di port 3002 host).
    print("[nota] PUBLIC_BASE_URL kosong — link memakai http://localhost:3002 (hanya dari host)")
    return "http://localhost:3002"


def _rupiah(n: int) -> str:
    return f"Rp{int(n):,}".replace(",", ".")


def _push_timeline(doc: dict, status: str, by: str) -> list:
    """Buat list timeline baru + satu event tambahan."""
    timeline = list(doc.get("timeline") or [])
    timeline.append({"status": status, "at": datetime.utcnow(), "by": by})
    return timeline


# ---------------------------------------------------------------
# Katalog Produk
# ---------------------------------------------------------------
@router.get("/products")
def list_products(active: Optional[bool] = None):
    query = {"active": active} if active is not None else {}
    docs = get_collection("products").find(query).sort("name", 1)
    return [_serialize(d) for d in docs]


@router.post("/products", status_code=http_status.HTTP_201_CREATED)
def create_product(payload: Product):
    col = get_collection("products")
    if col.find_one({"sku": payload.sku}):
        raise HTTPException(409, f"SKU sudah ada: {payload.sku}")
    res = col.insert_one(payload.model_dump())
    return _serialize(col.find_one({"_id": res.inserted_id}))


@router.put("/products/{sku}")
def update_product(sku: str, payload: Product):
    col = get_collection("products")
    if payload.sku != sku and col.find_one({"sku": payload.sku}):
        raise HTTPException(409, "SKU baru sudah dipakai")
    res = col.update_one({"sku": sku}, {"$set": payload.model_dump()})
    if res.matched_count == 0:
        raise HTTPException(404, "Produk tidak ditemukan")
    return _serialize(col.find_one({"sku": payload.sku}))


@router.delete("/products/{sku}", status_code=http_status.HTTP_204_NO_CONTENT)
def delete_product(sku: str):
    res = get_collection("products").delete_one({"sku": sku})
    if res.deleted_count == 0:
        raise HTTPException(404, "Produk tidak ditemukan")


# ---------------------------------------------------------------
# Pelanggan (agregasi dari orders — untuk dashboard admin)
# ---------------------------------------------------------------
@router.get("/customers")
def list_customers():
    """Ringkasan pelanggan: nama, jumlah order, total belanja, order terakhir."""
    pipeline = [
        {"$sort": {"created_at": 1}},
        {
            "$group": {
                "_id": "$customer_wa",
                "name": {"$last": "$customer_name"},
                "orderCount": {"$sum": 1},
                "totalSpent": {
                    "$sum": {
                        "$cond": [
                            {"$in": ["$status", ["accepted", "done"]]},
                            "$total_amount",
                            0,
                        ]
                    }
                },
                "lastOrderAt": {"$max": "$created_at"},
            }
        },
    ]
    out = []
    for d in get_collection("orders").aggregate(pipeline):
        wa = d["_id"]
        out.append(
            {
                "id": wa,
                "name": d.get("name") or wa,  # fallback: tampilkan nomornya
                "phone": wa,
                "orderCount": d.get("orderCount", 0),
                "totalSpent": d.get("totalSpent", 0),
                "lastOrderAt": d.get("lastOrderAt"),
                "status": "active" if d.get("orderCount", 0) > 1 else "new",
            }
        )
    return out


# ---------------------------------------------------------------
# Aturan Harga
# ---------------------------------------------------------------
@router.get("/pricing-rules")
def list_rules(active: Optional[bool] = None):
    query = {"active": active} if active is not None else {}
    docs = get_collection("pricing_rules").find(query)
    return [_serialize(d) for d in docs]


@router.post("/pricing-rules", status_code=http_status.HTTP_201_CREATED)
def create_rule(payload: PricingRule):
    res = get_collection("pricing_rules").insert_one(payload.model_dump())
    return _serialize(get_collection("pricing_rules").find_one({"_id": res.inserted_id}))


@router.delete("/pricing-rules/{rule_id}", status_code=http_status.HTTP_204_NO_CONTENT)
def delete_rule(rule_id: str):
    col = get_collection("pricing_rules")
    try:
        oid = ObjectId(rule_id)
    except Exception:
        raise HTTPException(400, "rule_id tidak valid")
    if col.delete_one({"_id": oid}).deleted_count == 0:
        raise HTTPException(404, "Aturan tidak ditemukan")


# ---------------------------------------------------------------
# Quote (Kalkulasi Harga)
# ---------------------------------------------------------------
@router.post("/quote", response_model=QuoteOut)
def quote(payload: QuoteRequest):
    try:
        return compute_quote(payload.lines, load_rules(), load_products(), payload.lead_days)
    except ValueError as exc:
        raise HTTPException(400, str(exc))


# ---------------------------------------------------------------
# Proses Pesan (Dialog + LLM Gateway) — untuk bot WhatsApp
# ---------------------------------------------------------------
class MessageIn(BaseModel):
    text: str
    wa_phone: Optional[str] = None


@router.post("/messages")
def send_message(payload: MessageIn):
    """Terima satu pesan → update sesi percakapan → intent + balasan + state.

    Sesi disimpan per `wa_phone`; parameter pesanan terakumulasi antar-pesan.
    `wa_phone` dinormalkan di hulu (JID GOWS `628xxx:69` → `628xxx`) agar
    sesi, order, dan pengiriman WA memakai nomor yang konsisten (bug 6 Des).
    """
    return dialog.handle_message(payload.text, notify.normalize_wa(payload.wa_phone))


class DesignAttachment(BaseModel):
    """Metadata file desain yang diunduh n8n dari WAHA."""

    filename: str
    mime: str
    size_bytes: int = 0
    url: str = ""


@router.post("/messages/{wa_phone}/design")
def attach_design(wa_phone: str, payload: DesignAttachment):
    """Terima file desain (dari WAHA/n8n) → simpan ke sesi → buat order bila parameter lengkap."""
    design = DesignFile(
        filename=payload.filename,
        mime=payload.mime,
        size_bytes=payload.size_bytes,
        url=payload.url,
    )
    return dialog.attach_design(notify.normalize_wa(wa_phone), design)


# ---------------------------------------------------------------
# Sesi Dialog
# ---------------------------------------------------------------
@router.get("/sessions/{wa_phone}")
def get_dialog_session(wa_phone: str):
    doc = dialog.get_session(notify.normalize_wa(wa_phone))
    if not doc:
        raise HTTPException(404, "Sesi tidak ditemukan")
    return _serialize(doc)


@router.delete("/sessions/{wa_phone}")
def delete_dialog_session(wa_phone: str):
    """Mulai percakapan baru (hapus sesi). Berguna saat demo/uji."""
    wa_phone = notify.normalize_wa(wa_phone)
    if not dialog.reset_session(wa_phone):
        raise HTTPException(404, "Sesi tidak ditemukan")
    return {"status": "reset", "wa_phone": wa_phone}


# ---------------------------------------------------------------
# Order
# ---------------------------------------------------------------
@router.post("/orders", status_code=http_status.HTTP_201_CREATED)
def create_order(payload: CreateOrderBody):
    """Buat order baru — status awal `new` + `is_seen=False` (FR-09.4).

    File desain bersifat OPSIONAL (FR-12); estimasi selesai dihitung otomatis
    dari kapasitas harian + antrean (FR-07).
    """
    try:
        doc = create_order_document(
            # Normalisasi: order lempar-manual juga bisa menerima nomor kotor
            # (mis. ditempel dari JID `628xxx:69`) — bug 6 Des 2026.
            customer_wa=notify.normalize_wa(payload.customer_wa),
            customer_name=payload.customer_name,
            lines=payload.lines,
            lead_days=payload.lead_days,
            design_files=payload.design_files,
            design_notes=payload.design_notes,
            target_deadline=payload.target_deadline,
        )
    except ValueError as exc:
        raise HTTPException(400, str(exc))
    return _serialize(doc)


@router.get("/orders")
def list_orders(
    status: Optional[str] = Query(None),
    unread: Optional[bool] = Query(None, description="true = hanya order belum dilihat (Pesanan Masuk)"),
    limit: int = Query(50, le=200),
):
    query = {}
    if status:
        query["status"] = status
    if unread is not None:
        query["is_seen"] = not unread
    docs = (
        get_collection("orders")
        .find(query)
        .sort("created_at", -1)
        .limit(limit)
    )
    return [_serialize(d) for d in docs]


@router.get("/orders/{order_no}")
def get_order(order_no: str):
    doc = get_collection("orders").find_one({"order_no": order_no})
    if not doc:
        raise HTTPException(404, "Order tidak ditemukan")
    return _serialize(doc)


class StatusUpdateBody(BaseModel):
    to: OrderStatus
    by: str = "admin"
    eta: Optional[str] = None  # estimasi selesai (opsional; default: hasil FR-07)
    reason: str = ""           # alasan reject (FR-10.3)


@router.patch("/orders/{order_no}/status")
def update_order_status(order_no: str, body: StatusUpdateBody):
    """Transisi status pesanan + pipeline otomatis (FR-09.9).

    - `accepted` (ACC)  → generate token UUID nota publik (/pay/{token}) +
      kirim LINK nota (berisi QRIS client-side) ke pelanggan via WA (FR-13, FR-10.2).
    - `rejected` (REJECT) → kirim alasan + tawaran revisi (FR-10.3).
    - `done` (SELESAI)  → kirim notifikasi selesai (FR-10.4).
    """
    col = get_collection("orders")
    doc = col.find_one({"order_no": order_no})
    if not doc:
        raise HTTPException(404, "Order tidak ditemukan")
    if body.to not in VALID_STATUSES:
        raise HTTPException(400, f"Status tidak valid: {body.to}")

    now = datetime.utcnow()
    timeline = list(doc.get("timeline") or [])
    timeline.append({"status": body.to, "at": now, "by": body.by})

    update: dict = {"$set": {"status": body.to, "timeline": timeline, "updated_at": now}}

    if body.to == "rejected":
        # simpan alasan reject agar tampil di dashboard (FR-10.3)
        update["$set"]["reject_reason"] = body.reason or "tidak dapat diproses saat ini"
    elif body.to in ("accepted", "done"):
        update["$unset"] = {"reject_reason": ""}  # bersihkan bila status pulih

    nota_token = None
    if body.to == "accepted":
        # FR-13 (revisi): nota = halaman web publik /pay/{token} — TIDAK ada PDF
        # di server. Token UUID dibuat saat ACC; status pembayaran yang sudah
        # lunas tidak di-reset bila order di-ACC ulang.
        pay = doc.get("payments") or {}
        nota_token = str(uuid.uuid4())
        update["$set"]["payments.token"] = nota_token
        if pay.get("status") not in _PAID_LEGACY:
            update["$set"]["payments.status"] = "pending"
        update["$set"]["estimated_finish"] = body.eta or doc.get("estimated_finish")

    col.update_one({"order_no": order_no}, update)
    new_doc = col.find_one({"order_no": order_no})

    # ---- Notifikasi pelanggan (FR-10) — best-effort ----
    reply = None
    if body.to == "accepted" and nota_token:
        eta = new_doc.get("estimated_finish")
        link = f"{_nota_base_url()}/pay/{nota_token}"
        reply = (
            f"Pesanan *{order_no}* sudah di-ACC admin ✅\n"
            f"Total: {_rupiah(doc['total_amount'])}. Estimasi selesai: *{eta}*.\n\n"
            f"Nota & pembayaran QRIS di sini ya 👇\n{link}\n\n"
            "Buka linknya, scan QRIS, lalu tekan tombol *Saya Sudah Bayar* 🙏"
        )
        notify.send_text(doc["customer_wa"], reply)
    elif body.to == "rejected":
        reason = body.reason or "tidak dapat diproses saat ini"
        reply = (
            f"Mohon maaf, pesanan *{order_no}* tidak dapat kami proses. "
            f"Alasan: {reason}. "
            "Kalau mau revisi, kabari kami ya — senang membantu! 🙏"
        )
        notify.send_text(doc["customer_wa"], reply)
    elif body.to == "done":
        reply = (
            f"Pesanan *{order_no}* sudah SELESAI 🎉 "
            "Terima kasih sudah memesan, sampai jumpa di pesanan berikutnya!"
        )
        notify.send_text(doc["customer_wa"], reply)

    result = _serialize(new_doc)
    result["reply"] = reply  # teks notifikasi (n8n bisa kirim ulang bila perlu)
    return result


@router.patch("/orders/{order_no}/seen")
def mark_order_seen(order_no: str, by: str = "admin"):
    """FR-09.5: owner membuka order → `is_seen=True`; `new` → `pending` (FR-08.2)."""
    col = get_collection("orders")
    doc = col.find_one({"order_no": order_no})
    if not doc:
        raise HTTPException(404, "Order tidak ditemukan")

    update: dict = {"$set": {"is_seen": True, "updated_at": datetime.utcnow()}}
    if doc.get("status") == "new":
        update["$set"]["status"] = "pending"
        update["$set"]["timeline"] = _push_timeline(doc, "pending", by)

    col.update_one({"order_no": order_no}, update)
    return _serialize(col.find_one({"order_no": order_no}))


# ---------------------------------------------------------------
# File Desain pada Order (opsional — FR-12)
# ---------------------------------------------------------------
@router.post("/orders/{order_no}/design")
def add_order_design(order_no: str, payload: DesignAttachment):
    """Lampirkan file desain ke order (media lampiran — tidak mengubah status)."""
    col = get_collection("orders")
    doc = col.find_one({"order_no": order_no})
    if not doc:
        raise HTTPException(404, "Order tidak ditemukan")

    design = DesignFile(
        filename=payload.filename,
        mime=payload.mime,
        size_bytes=payload.size_bytes,
        url=payload.url,
    )
    col.update_one(
        {"order_no": order_no},
        {
            "$push": {"design_files": design.model_dump()},
            "$set": {"updated_at": datetime.utcnow()},
        },
    )
    return _serialize(col.find_one({"order_no": order_no}))


class DesignValidationBody(BaseModel):
    status: str  # approved | rejected
    note: str = ""


@router.patch("/orders/{order_no}/design/{design_index}")
def validate_order_design(order_no: str, design_index: int, body: DesignValidationBody):
    """Validasi desain oleh admin (terima/tolak file) — dipakai dashboard Next.js."""
    if body.status not in ("approved", "rejected"):
        raise HTTPException(400, "status harus 'approved' atau 'rejected'")

    col = get_collection("orders")
    doc = col.find_one({"order_no": order_no})
    if not doc:
        raise HTTPException(404, "Order tidak ditemukan")

    files = list(doc.get("design_files") or [])
    if design_index < 0 or design_index >= len(files):
        raise HTTPException(404, f"File desain index {design_index} tidak ditemukan")

    prev_status = files[design_index].get("status")
    files[design_index]["status"] = body.status
    files[design_index]["note"] = body.note
    col.update_one(
        {"order_no": order_no},
        {"$set": {"design_files": files, "updated_at": datetime.utcnow()}},
    )

    # Notifikasi WA ke pelanggan (best-effort — blueprint desain §0.6 + permintaan
    # user 6 Des: approve juga dinotifikasikan). Kirim HANYA saat transisi status
    # (mis. pending → rejected/approved) — validasi ulang dengan status sama
    # tidak dobel-kirim. Kegagalan kirim tidak menggagalkan PATCH ini.
    if body.status != prev_status:
        fname = files[design_index].get("filename") or f"#{design_index + 1}"
        if body.status == "rejected":
            note = (body.note or "").strip()
            alasan = f" Alasan: {note}." if note else ""
            teks = (
                f"Desain *{fname}* ditolak admin.{alasan} "
                "Mohon kirim ulang file desain yang direvisi di chat ini ya 🙏"
            )
        elif body.status == "approved":
            teks = (
                f"Kabar baik! Desain *{fname}* sudah disetujui admin ✅ "
                "Pesanan kamu akan segera kami proses ya — terima kasih! 🙏"
            )
        else:
            teks = None
        if teks:
            notify.send_text(doc.get("customer_wa") or "", teks)

    return _serialize(col.find_one({"order_no": order_no}))


# ---------------------------------------------------------------
# Pembayaran QRIS + verifikasi bukti bayar (FR-11 & FR-14)
# ---------------------------------------------------------------
class PaymentProofBody(BaseModel):
    """Metadata bukti bayar (foto/screenshot) yang diunduh n8n dari WAHA."""

    filename: str
    mime: str
    size_bytes: int = 0
    url: str = ""


@router.post("/orders/{order_no}/payment/proof")
def submit_payment_proof(order_no: str, payload: PaymentProofBody):
    """FR-14.1–14.2: simpan bukti bayar pelanggan + notifikasi ke owner."""
    col = get_collection("orders")
    doc = col.find_one({"order_no": order_no})
    if not doc:
        raise HTTPException(404, "Order tidak ditemukan")

    ref = payload.url or payload.filename
    timeline = _push_timeline(doc, "payment_proof_received", "customer")
    col.update_one(
        {"order_no": order_no},
        {
            "$set": {
                "payments.proof_media_ref": ref,
                "timeline": timeline,
                "updated_at": datetime.utcnow(),
            }
        },
    )

    reply = (
        f"Terima kasih, bukti pembayaran untuk pesanan *{order_no}* sudah kami terima ✅\n"
        "Mohon tunggu konfirmasi dari admin ya 🙏"
    )
    notify.send_text(doc["customer_wa"], reply)
    notify.notify_owner(
        f"💸 Bukti bayar BARU untuk pesanan *{order_no}* "
        f"(total {_rupiah(doc['total_amount'])}). "
        "Silakan cek & konfirmasi di dashboard."
    )

    return {
        "order": _serialize(col.find_one({"order_no": order_no})),
        "reply": reply,
    }


class PaymentDecisionBody(BaseModel):
    decision: Literal["sudah_masuk", "belum_masuk"]
    by: str = "admin"


@router.patch("/orders/{order_no}/payment")
def decide_payment(order_no: str, body: PaymentDecisionBody):
    """FR-14.3–14.5: OVERRIDE MANUAL owner (jalur cadangan: transfer bank/lain,
    sengketa, atau link nota gagal). Jalur utama = callback gateway simulasi.

    - `sudah_masuk` → payments.status="paid" + paid_via="manual" + paid_at,
      bot kirim konfirmasi "segera diproduksi".
    - `belum_masuk` → status tetap pending, bot minta cek ulang.
    - Order yang sudah LUNAS (gateway/manual) → 409 tanpa efek samping:
      tidak ada pesan ulang, timeline tidak bertambah (UI menyembunyikan
      tombol ini untuk order lunas; guard di sini sebagai source of truth).
    """
    col = get_collection("orders")
    doc = col.find_one({"order_no": order_no})
    if not doc:
        raise HTTPException(404, "Order tidak ditemukan")

    # Guard: pembayaran sudah lunas (jalur utama gateway ATAU override manual)
    # = terminal. Tanpa ini, klik [Sudah Masuk] berulang menimpa paid_via,
    # menambah timeline, dan mengirim ulang pesan konfirmasi ke pelanggan
    # (bug nyata dilaporkan owner, 6 Des 2026). Override manual hanya berlaku
    # saat payments masih pending.
    pay = _normalize_payment(doc.get("payments"))
    if pay.get("status") == "paid":
        via = "payment link (QRIS)" if pay.get("paid_via") == "link" else "konfirmasi manual"
        raise HTTPException(
            409,
            detail=(
                f"Pembayaran {order_no} sudah LUNAS via {via} — "
                "override manual tidak diperlukan (bukti: halaman nota)."
            ),
        )

    now = datetime.utcnow()
    if body.decision == "sudah_masuk":
        # Override manual: set paid + paid_via="manual" (pengganti confirmed_by)
        timeline = _push_timeline(doc, "payment_confirmed", body.by)
        col.update_one(
            {"order_no": order_no},
            {
                "$set": {
                    "payments.status": "paid",
                    "payments.paid_at": now,
                    "payments.paid_via": "manual",
                    "timeline": timeline,
                    "updated_at": now,
                }
            },
        )
        eta = doc.get("estimated_finish") or "-"
        reply = (
            f"Pembayaran pesanan *{order_no}* sudah terkonfirmasi ✅ "
            "Pesanan segera kami produksi.\n"
            f"Estimasi selesai: *{eta}*."
        )
    else:
        # FR-14.4: pembayaran belum diterima (status tetap pending)
        timeline = _push_timeline(doc, "payment_not_received", body.by)
        col.update_one(
            {"order_no": order_no},
            {"$set": {"timeline": timeline, "updated_at": now}},
        )
        reply = (
            f"Mohon maaf, pembayaran untuk pesanan *{order_no}* *belum diterima*. "
            "Mohon cek kembali bukti bayarnya lalu kirim ulang ya 🙏"
        )

    notify.send_text(doc["customer_wa"], reply)
    return {
        "order": _serialize(col.find_one({"order_no": order_no})),
        "reply": reply,
    }


# ---------------------------------------------------------------
# Nota publik (token UUID) + gateway bayar simulasi (webhook-style)
# ---------------------------------------------------------------
class PaymentCallbackBody(BaseModel):
    """Payload webhook gateway simulasi (mirip Midtrans/Xendit settlement).

    Untuk produksi: ganti pemanggilnya menjadi webhook gateway riil (dengan
    signature verification) — alur backend/DB/FE tidak perlu berubah.
    """

    event: str = "payment.settled"
    reference: str = ""  # id transaksi gateway (opsional, hanya informasi)


@router.get("/pay/{token}")
def get_nota_by_token(token: str):
    """Data nota publik untuk halaman `/pay/{token}` (di-fetch SERVER-SIDE oleh FE).

    Backend tidak publik — FE berperan BFF; endpoint ini diakses via token UUID
    (capability URL, batasan disengaja untuk simulasi).
    """
    doc = get_collection("orders").find_one({"payments.token": token})
    if not doc:
        raise HTTPException(404, "Nota tidak ditemukan")

    pay = _normalize_payment(doc.get("payments"))
    return {
        "order_no": doc.get("order_no"),
        "customer_name": doc.get("customer_name") or "-",
        "customer_wa": doc.get("customer_wa"),
        "created_at": doc.get("created_at"),
        "items": [
            {
                "product_name": it.get("product_name"),
                "size_breakdown": it.get("size_breakdown") or {},
                "print_type": it.get("print_type", "rubber"),
                "color_count": it.get("color_count", 1),
                "unit_price": it.get("unit_price", 0),
                "line_total": it.get("line_total", 0),
            }
            for it in (doc.get("items") or [])
        ],
        "total_amount": doc.get("total_amount", 0),
        "target_deadline": doc.get("target_deadline"),
        "estimated_finish": doc.get("estimated_finish"),
        "payment": {
            "status": pay.get("status", "pending"),
            "paid_via": pay.get("paid_via"),
            "paid_at": pay.get("paid_at"),
        },
        "qris_payload": _qris_payload(doc.get("order_no", ""), doc.get("total_amount", 0)),
    }


@router.post("/pay/{token}/callback")
def payment_callback(token: str, body: PaymentCallbackBody):
    """Webhook gateway simulasi: `{event:"payment.settled", ...}` → lunas.

    - Set payments.status="paid", paid_via="link", paid_at.
    - Kirim notifikasi WA "segera diproduksi" (best-effort).
    - IDEMPOTEN: callback ulang saat sudah lunas → 200 tanpa efek samping ganda
      (tanpa timeline duplikat, tanpa notifikasi ulang).
    """
    col = get_collection("orders")
    doc = col.find_one({"payments.token": token})
    if not doc:
        raise HTTPException(404, "Nota tidak ditemukan")

    pay = _normalize_payment(doc.get("payments"))
    order_no = doc.get("order_no", "")

    if pay.get("status") == "paid" or body.event != "payment.settled":
        # Idempoten: sudah lunas (atau event tak dikenal) → tidak ada efek samping.
        return {
            "status": "already_paid" if pay.get("status") == "paid" else "ignored",
            "order_no": order_no,
            "payment": pay,
        }

    now = datetime.utcnow()
    timeline = _push_timeline(doc, "payment_settled", "gateway")
    col.update_one(
        {"payments.token": token},
        {
            "$set": {
                "payments.status": "paid",
                "payments.paid_at": now,
                "payments.paid_via": "link",
                "timeline": timeline,
                "updated_at": now,
            }
        },
    )

    eta = doc.get("estimated_finish") or "-"
    reply = (
        f"Pembayaran pesanan *{order_no}* sudah kami terima ✅ "
        "Pesanan segera kami produksi.\n"
        f"Estimasi selesai: *{eta}*."
    )
    notify.send_text(doc["customer_wa"], reply)

    new_doc = col.find_one({"payments.token": token})
    return {
        "status": "paid",
        "order_no": order_no,
        "payment": _normalize_payment((new_doc or {}).get("payments")),
        "reply": reply,
    }
