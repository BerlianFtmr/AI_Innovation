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
    digits = re.sub(r"\D", "", wa_phone or "")
    return f"{digits}@c.us" if digits else ""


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


def send_file(wa_phone: str, url: str, filename: str, mimetype: str = "application/pdf") -> bool:
    """Kirim file (mis. nota PDF) lewat URL yang bisa diakses WAHA.

    `url` biasanya memakai `settings.backend_base_url` (http://backend:8000)
    agar terjangkau dari dalam network Docker.
    """
    chat_id = _chat_id(wa_phone)
    if not chat_id or not url:
        return False
    try:
        with httpx.Client(timeout=30) as client:
            r = client.post(
                f"{settings.waha_base_url}/api/sendFile",
                json={
                    "session": settings.waha_session,
                    "chatId": chat_id,
                    "file": {"url": url, "mimetype": mimetype},
                    "fileName": filename,
                },
                headers=_headers(),
            )
            r.raise_for_status()
        return True
    except Exception as exc:  # noqa: BLE001
        print(f"[notify] kirim file gagal: {exc}")
        return False


def notify_owner(text: str) -> bool:
    """FR-14.2: kabari owner (mis. ada bukti bayar baru). Best-effort."""
    if not settings.owner_wa:
        return False
    return send_text(settings.owner_wa, text)
