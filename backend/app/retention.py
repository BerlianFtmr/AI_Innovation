"""Retensi file pelanggan — jaga volume `design_data` tidak membengkak.

Prinsip "seimbang" (data bisnis vs file fisik):
- Data order tetap selamanya di MongoDB (kecil, bukti transaksi) — TIDAK dihapus.
- Nota sudah TIDAK berupa file (halaman web `/pay/{token}` — keputusan 6 Des 2026);
  satu-satunya file fisik yang diretensi adalah file desain pelanggan.
- File desain dihapus otomatis setelah `RETENTION_DAYS` hari untuk order yang
  sudah selesai/ditolak.
- Order yang masih aktif (`new`/`pending`/`accepted`) TIDAK pernah disentuh,
- File yang masih dirujuk order aktif/muda juga tidak pernah dihapus.

Ruang lingkup: HANYA folder milik project ini (`settings.design_dir`). Tidak
menyentuh container, image, atau volume project Docker lain di host.
"""

import os
import threading
import time
from datetime import datetime, timedelta

from app.config import settings

# Order dengan status ini (atau yang dibuat < RETENTION_DAYS) file-nya dipertahankan
ACTIVE_STATUSES = ("new", "pending", "accepted")
# Pembersihan berjalan 1x saat startup, lalu setiap 24 jam
CLEAN_INTERVAL = 24 * 3600


def _referenced_files() -> set:
    """Kumpulkan nama file yang masih dipakai order aktif / order muda."""
    from app.db import get_collection

    referenced: set = set()
    days = max(settings.retention_days, 1)
    cutoff = datetime.utcnow() - timedelta(days=days)

    # Order masih aktif ATAU masih lebih muda dari masa retensi → file dipertahankan
    query = {
        "$or": [
            {"status": {"$in": list(ACTIVE_STATUSES)}},
            {"created_at": {"$gt": cutoff}},
        ]
    }
    projection = {"design_files": 1}
    for doc in get_collection("orders").find(query, projection):
        for design in doc.get("design_files") or []:
            path = (design or {}).get("url")
            if path:
                referenced.add(os.path.basename(str(path)))
    return referenced


def cleanup_once() -> dict:
    """Hapus file desain lama yang tidak lagi dirujuk order aktif. Best-effort.

    Return: {"enabled", "deleted", "kept", "freed_bytes"}.
    """
    if settings.retention_days <= 0:
        return {"enabled": False, "deleted": 0, "kept": 0, "freed_bytes": 0}

    cutoff_ts = time.time() - settings.retention_days * 86400
    referenced = _referenced_files()
    deleted = kept = 0
    freed = 0

    dir_path = settings.design_dir
    if os.path.isdir(dir_path):
        for name in os.listdir(dir_path):
            path = os.path.join(dir_path, name)
            if not os.path.isfile(path):
                continue
            # Pertahankan bila masih dirujuk order aktif ATAU masih muda (mtime)
            try:
                if name in referenced or os.path.getmtime(path) >= cutoff_ts:
                    kept += 1
                    continue
                freed += os.path.getsize(path)
                os.remove(path)
                deleted += 1
            except OSError:
                kept += 1

    return {"enabled": True, "deleted": deleted, "kept": kept, "freed_bytes": freed}


def _loop() -> None:
    while True:
        try:
            stats = cleanup_once()
            if stats.get("deleted"):
                print(f"[retention] file dibersihkan: {stats}")
        except Exception as exc:  # noqa: BLE001 — jangan pernah crash loop
            print(f"[retention] pembersihan gagal (dicoba lagi 24 jam lagi): {exc}")
        time.sleep(CLEAN_INTERVAL)


def start_retention_loop() -> None:
    """Jalankan pembersihan latar belakang: 1x langsung, lalu tiap 24 jam.

    Thread daemon — mati otomatis saat proses backend berhenti.
    """
    threading.Thread(target=_loop, name="retention", daemon=True).start()
