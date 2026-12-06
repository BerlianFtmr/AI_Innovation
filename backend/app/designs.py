"""File desain pelanggan (FR-12) — upload media dari WAHA via n8n + serve untuk dashboard.

Alur media:
    WA (gambar) → WAHA (unduh otomatis, serve di /api/files/...) → n8n unduh &
    upload ke sini → file tersimpan di `settings.design_dir`, metadata masuk ke
    sesi percakapan (dialog.attach_design) → bila parameter pesanan sudah
    lengkap, order langsung dibuat → balasan konfirmasi dikirim bot.
"""

import os
import uuid

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse

from app.config import settings
from app.dialog import attach_design
from app.models import DesignFile
from app.notify import normalize_wa

router = APIRouter(prefix="/api")

ALLOWED_MIME = ("image/png", "image/jpeg", "image/webp", "application/pdf")
IMAGE_EXT_BY_MIME = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
    "application/pdf": ".pdf",
}
MAX_SIZE = 10 * 1024 * 1024  # 10 MB


def _safe_name(filename: str, mime: str) -> str:
    """Nama file tersimpan: acak + ekstensi aman (hindari path traversal)."""
    ext = os.path.splitext(filename or "")[1].lower()
    if ext not in IMAGE_EXT_BY_MIME.values():
        ext = IMAGE_EXT_BY_MIME.get(mime, ".bin")
    return f"{uuid.uuid4().hex[:12]}{ext}"


@router.post("/designs/upload")
async def upload_design(
    file: UploadFile = File(...),
    wa_phone: str = Form(...),
    caption: str = Form(""),
):
    """Terima file desain (n8n unduh dari WAHA → upload multipart ke sini).

    Metadata + balasan konfirmasi dikembalikan (field `reply`) untuk dikirim
    balik ke pengirim via WAHA.
    """
    mime = file.content_type or ""
    if mime not in ALLOWED_MIME:
        raise HTTPException(400, f"Tipe file '{mime}' tidak didukung (pakai PNG/JPG/WEBP/PDF)")

    content = await file.read()
    if not content:
        raise HTTPException(400, "File kosong")
    if len(content) > MAX_SIZE:
        raise HTTPException(413, "File terlalu besar (maksimal 10 MB)")

    os.makedirs(settings.design_dir, exist_ok=True)
    saved_name = _safe_name(file.filename, mime)
    with open(os.path.join(settings.design_dir, saved_name), "wb") as f:
        f.write(content)

    design = DesignFile(
        filename=file.filename or saved_name,
        mime=mime,
        size_bytes=len(content),
        url=f"/api/designs/{saved_name}",
        note=caption or "",
    )
    # Normalisasi nomor — form WAHA bisa memuat JID GOWS `628xxx:69` (bug 6 Des).
    return attach_design(normalize_wa(wa_phone), design)


@router.get("/designs/{name}")
def get_design(name: str):
    """Serve file desain (preview di dashboard admin)."""
    path = os.path.join(settings.design_dir, os.path.basename(name))
    if not os.path.isfile(path):
        raise HTTPException(404, "File tidak ditemukan")
    return FileResponse(path)
