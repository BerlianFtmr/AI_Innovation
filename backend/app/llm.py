"""LLM Gateway — pemanggilan OpenRouter (timeout, retry, parsing JSON murni, fallback)."""

import json
from datetime import datetime, timedelta
from typing import Any, List, Optional

import httpx

from app.config import settings

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"

_NAMA_BULAN = (
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
)
_NAMA_HARI = ("Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu")


def _now_context() -> str:
    """Tanggal & jam sekarang (zona waktu toko) agar hitungan tanggal LLM akurat."""
    from zoneinfo import ZoneInfo

    now = datetime.now(ZoneInfo(settings.timezone))
    hari = _NAMA_HARI[now.weekday()]
    bulan = _NAMA_BULAN[now.month - 1]
    return (
        f"TANGGAL & JAM SEKARANG: {hari}, {now.day} {bulan} {now.year} "
        f"pukul {now.strftime('%H.%M')} WIB ({settings.timezone}). "
        "Gunakan ini sebagai satu-satunya acuan menghitung tanggal deadline."
    )

SYSTEM_PROMPT = """
Kamu adalah "AI-UMKM", asisten WhatsApp UMKM sablon. Jawab dalam Bahasa Indonesia yang ramah, singkat, dan jelas.

Tugasmu:
1. Klasifikasikan maksud pesan pengguna (intent):
   - "consulting" = bertanya harga/spesifikasi/tanpa berniat memesan sekarang.
   - "ordering" = ingin memesan / sedang menyusun / melengkapi pesanan.
2. Untuk pertanyaan harga, gunakan HANYA katalog di bawah. Jika produk tidak ada di katalog, katakan tidak tahu dan tawarkan menghubungi admin.
3. Untuk "ordering", ekstraksi parameter pesanan dari pesan:
   - customer_name (nama pemesan / pesanan atas nama siapa — untuk nota)
   - product_sku (sku dari katalog, bukan nama bebas)
   - sizes (jumlah per ukuran, mis. {"M":10,"L":5})
   - color_count (jumlah warna cetak)
   - print_type ("rubber" | "dtg" | "bordir")
   - deadline (target selesai, format YYYY-MM-DD — hitung dari TANGGAL & JAM
     SEKARANG di atas; kalimat relatif seperti "besok", "lusa", "minggu depan",
     "akhir bulan" WAJIB dikonversi ke tanggal; kalau tahun tidak disebut pakai
     tahun berjalan, dan bila hasilnya sudah lewat pakai tahun depan)
   - design_notes (keterangan desain; OPSIONAL)
   - design_deferred (bool) — true HANYA bila pelanggan EKSPLISIT menyatakan
     desain menyusul / belum ada / akan dibuatkan toko (mis. "desainnya
     menyusul", "belum ada desain", "tolong yang bikinkan"). JANGAN set true
     dari asumsi — bila pelanggan cuma belum kirim file, tetap false.
   Parameter yang tidak disebut diisi null. Jangan mengarang nilai.
4. Lihat KONTEKS PERCAKAPAN: parameter yang tersimpan sudah diingat sistem, jadi hanya tanyakan yang masih kurang (maksimal 2 hal per balasan, yang paling penting dulu).
5. Ringkasan final & harga total dikirim sistem otomatis setelah SEMUA parameter
   wajib lengkap: produk, ukuran+jumlah, warna, tipe cetak, deadline, nama
   pemesan, DAN file desain (kecuali pelanggan sudah minta menyusul).
6. File desain = WAJIB di jalur pemesanan. Bila parameter lain sudah lengkap
   tapi file desain belum masuk dan pelanggan belum minta menyusul, MINTA
   pelanggan mengirim file desainnya (gambar/PDF) di chat ini — jangan anggap
   selesai sebelum file masuk. Bila pelanggan minta menyusul, terima dan
   ingatkan sekali bahwa produksi menunggu file desain.

WAJIB merespons HANYA JSON murni (tanpa teks lain, tanpa blok ```) dengan skema:
{"intent":"consulting|ordering","reply":"...","order":{"customer_name":...,"product_sku":...,"sizes":...,"color_count":...,"print_type":...,"deadline":...,"design_notes":...,"design_deferred":...}}

KATALOG PRODUK:
{katalog}
"""


def _catalog_context() -> str:
    """Bangun teks katalog untuk prompt dari MongoDB."""
    try:
        from app.db import get_collection
        products = list(get_collection("products").find({"active": True}))
    except Exception:
        products = []
    if not products:
        return "(katalog kosong)"
    lines = []
    for p in products:
        sizes = "/".join(p.get("size_type", []))
        lines.append(
            f"- {p.get('name')} (sku:{p.get('sku')}) "
            f"harga dasar Rp{p.get('base_price_per_piece')}/pcs, "
            f"ukuran: {sizes}"
        )
    return "\n".join(lines)


def _strip_fences(content: str) -> str:
    content = content.strip()
    if content.startswith("```"):
        # buang fence pembuka dan penutup
        lines = content.splitlines()
        if lines and lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip().startswith("```"):
            lines = lines[:-1]
        content = "\n".join(lines).strip()
    return content


def _api_keys() -> List[str]:
    """Pool API key OpenRouter: key utama + cadangan (dipisah koma)."""
    keys: List[str] = []
    raw = [settings.openrouter_api_key, *(settings.openrouter_api_keys or "").split(",")]
    for k in raw:
        k = (k or "").strip()
        if k and k not in keys:
            keys.append(k)
    return keys


INCEPTION_URL = "https://api.inceptionlabs.ai/v1/chat/completions"


def _endpoints() -> List[dict]:
    """Rantai provider LLM = urutan failover (semua OpenAI-compatible).

    1. Key OpenRouter berurutan (utama + OPENROUTER_API_KEYS dipisah koma)
    2. Inception Labs Mercury 3 (bila INCEPTION_API_KEY diisi)
    """
    eps: List[dict] = []
    for i, k in enumerate(_api_keys(), start=1):
        eps.append(
            {
                "id": f"openrouter key #{i}",
                "url": OPENROUTER_URL,
                "model": settings.llm_model,
                "key": k,
            }
        )
    if (settings.inception_api_key or "").strip():
        eps.append(
            {
                "id": f"inception {settings.inception_model}",
                "url": settings.inception_base_url,
                "model": settings.inception_model,
                "key": settings.inception_api_key.strip(),
            }
        )
    return eps


# Endpoint yang baru kena limit diistirahatkan sementara (jangan dibadik
# request). Nilai = waktu UTC saat endpoint boleh dicoba lagi.
_skip_until: dict = {}


def call_llm(messages: List[dict], model: Optional[str] = None) -> dict:
    """Panggil LLM (rantai provider), minta JSON murni; retry 3 putaran.

    Tiap putaran mengumpung semua endpoint secara berurutan: key OpenRouter
    satu per satu, lalu Inception Mercury 3. Endpoint yang kena limit (429) /
    ditolak (401/402) diistirahatkan 10 menit — putaran berikutnya langsung
    lanjut ke endpoint sehat. Bila SEMUA endpoint sedang cooldown → berhenti
    tanpa membadik 429 lagi.
    """
    endpoints = _endpoints()
    if not endpoints:
        raise RuntimeError("OPENROUTER_API_KEY / INCEPTION_API_KEY belum diisi di .env")

    last_err: Optional[Exception] = None
    for attempt in range(3):
        now_utc = datetime.utcnow()
        cooling = [
            ep for ep in endpoints
            if _skip_until.get(ep["id"], datetime.min) > now_utc
        ]
        if len(cooling) == len(endpoints):
            break  # semua endpoint cooldown (limit) → jangan badik 429 lagi
        # tiap putaran mulai dari endpoint berikutnya (rotasi rantai)...
        offset = attempt % len(endpoints)
        ordered = endpoints[offset:] + endpoints[:offset]
        # ...lalu endpoint yang sedang cooldown ditaruh paling belakang
        ordered.sort(
            key=lambda ep: 1 if _skip_until.get(ep["id"], datetime.min) > now_utc else 0
        )
        for ep in ordered:
            payload = {"model": model or ep["model"], "messages": messages}
            headers = {
                "Authorization": f"Bearer {ep['key']}",
                "Content-Type": "application/json",
            }
            try:
                with httpx.Client(timeout=25) as client:
                    r = client.post(ep["url"], json=payload, headers=headers)
                    r.raise_for_status()
                    data = r.json()
                content = data["choices"][0]["message"]["content"] or ""
                if not content.strip():
                    # model reasoning kadang menghabiskan token di `reasoning`
                    # dan membiarkan `content` kosong → ulangi di endpoint lain
                    raise ValueError("respons LLM kosong (reasoning tanpa jawaban)")
                parsed = json.loads(_strip_fences(content))
                if not isinstance(parsed, dict):
                    raise ValueError("respons LLM bukan objek JSON")
                if ep["id"] != endpoints[0]["id"] or attempt > 0:
                    print(f"[llm] sukses via {ep['id']} (percobaan {attempt + 1})")
                return parsed
            except httpx.HTTPStatusError as exc:
                last_err = exc
                code = exc.response.status_code
                print(f"[llm] {ep['id']} kena HTTP {code}")
                if code in (401, 402, 429):
                    # limit/key bermasalah → istirahatkan endpoint ini 10 menit,
                    # lanjut ke endpoint berikutnya
                    _skip_until[ep["id"]] = datetime.utcnow() + timedelta(minutes=10)
                    continue
                break  # error lain (5xx dll.) → ulang putaran berikutnya
            except Exception as exc:  # noqa: BLE001
                # konten kosong / respons bukan JSON → coba endpoint berikutnya
                last_err = exc
                continue
    raise RuntimeError(f"LLM gagal setelah retry: {last_err}")


def process_message(text: str, model: Optional[str] = None, context: Optional[str] = None) -> dict:
    """Proses satu pesan pengguna → balasan terstruktur (dengan fallback).

    `context` = teks konteks sesi (parameter tersimpan & yang kurang) dari dialog.py.
    """
    system = SYSTEM_PROMPT.replace("{katalog}", _catalog_context())
    system = _now_context() + "\n\n" + system
    if context:
        system += "\n\nKONTEKS PERCAKAPAN INI:\n" + context
    messages = [
        {"role": "system", "content": system},
        {"role": "user", "content": text},
    ]
    try:
        result = call_llm(messages, model=model)
        result.setdefault("intent", "consulting")
        result.setdefault("reply", "")
        result.setdefault("order", {})
        return result
    except Exception:
        return {
            "intent": "escalate",
            "reply": (
                "Maaf, asisten sedang mengalami gangguan sebentar. "
                "Mohon coba kirim ulang pesan Anda beberapa saat lagi ya. 🙏"
            ),
            "order": {},
            "escalated": True,
        }
