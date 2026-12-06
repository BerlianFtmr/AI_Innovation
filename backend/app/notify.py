"""Notifikasi WhatsApp via WAHA (best-effort) — FR-10 & FR-14.

Semua fungsi di modul ini TIDAK boleh membuat alur utama gagal:
kegagalan kirim hanya dicatat ke log dan dikembalikan sebagai False.
Kirim ulang/trigger ulang tetap bisa dilakukan n8n bila diperlukan.
"""

import re

import httpx

from app.config import settings


def _chat_id(wa_phone: str) -> str:
    """Nomor WA → chatId WAHA (format `628xxx@c.us`)."""
    digits = normalize_wa(wa_phone)
    return f"{digits}@c.us" if digits else ""


def normalize_wa(wa_phone: str | None) -> str:
    """Bersihkan nomor/JID WhatsApp → digit polos (sumber: WAHA/GOWS webhook).

    Menangani semua bentuk yang pernah terlihat:
      - `628xxx` polos (order lempar manual)
      - `628xxx:69` — JID GOWS dengan **device suffix** `:NN` (bug 6 Des 2026:
        suffix ikut terbaca digit sehingga WA ACC terkirim ke nomor salah dan
        WAHA menolak `recipient is not on WhatsApp`)
      - `628xxx@c.us` / `628xxx:69@c.us` / `628xxx@s.whatsapp.net`
      - `+62…`, spasi, dash
    Return `""` bila tidak ada digit sama sekali.
    """
    raw = (wa_phone or "").strip()
    raw = raw.split("@", 1)[0]  # buang domain JID (@c.us, @s.whatsapp.net, @lid)
    raw = raw.split(":", 1)[0]  # buang suffix device GOWS (:NN)
    return re.sub(r"\D", "", raw)


def _headers() -> dict:
    return {"X-Api-Key": settings.waha_api_key} if settings.waha_api_key else {}


def send_text(wa_phone: str, text: str) -> bool:
    """Kirim pesan teks ke pelanggan/owner (FR-10). Best-effort."""
    chat_id = _chat_id(wa_phone)
    if not chat_id or not text:
        return False
    try:
        with httpx.Client(timeout=15) as client:
            r = client.post(
                f"{settings.waha_base_url}/api/sendText",
                json={
                    "session": settings.waha_session,
                    "chatId": chat_id,
                    "text": text,
                },
                headers=_headers(),
            )
            r.raise_for_status()
        return True
    except Exception as exc:  # noqa: BLE001
        print(f"[notify] kirim teks gagal: {exc}")
        return False


def notify_owner(text: str) -> bool:
    """FR-14.2: kabari owner (mis. ada bukti bayar baru). Best-effort."""
    if not settings.owner_wa:
        return False
    return send_text(settings.owner_wa, text)
