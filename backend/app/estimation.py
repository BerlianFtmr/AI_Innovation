"""Estimasi tanggal selesai produksi (FR-07).

Rumus (sesuai SRS FR-07.1):
    pcs_antrean  = total pcs pesanan aktif yang belum selesai (new/pending/accepted)
    hari_butuh   = ceil((pcs_antrean + pcs_pesanan_baru) / kapasitas_harian)
    estimasi     = hari ini + hari_butuh

FR-07.2: jika deadline pelanggan < estimasi → `deadline_feasible=False`
dan sistem menawarkan estimasi realistis (dipakai dialog bot & dashboard).
"""

import math
from datetime import date, datetime, timedelta
from typing import Optional
from zoneinfo import ZoneInfo

from app.config import settings
from app.db import get_collection

# Status pesanan yang masih menempati kapasitas produksi (belum selesai)
ACTIVE_STATUSES = ("new", "pending", "accepted")


def _today() -> date:
    return datetime.now(ZoneInfo(settings.timezone)).date()


def _pcs_of(doc: dict) -> int:
    return sum(
        sum((it.get("size_breakdown") or {}).values())
        for it in doc.get("items", [])
    )


def active_queue_pcs(exclude_order_no: Optional[str] = None) -> int:
    """Total pcs dari semua pesanan aktif (antrean produksi)."""
    query = {"status": {"$in": list(ACTIVE_STATUSES)}}
    if exclude_order_no:
        query["order_no"] = {"$ne": exclude_order_no}
    return sum(_pcs_of(d) for d in get_collection("orders").find(query))


def estimate_completion(
    order_pcs: int,
    target_deadline: Optional[str] = None,
    exclude_order_no: Optional[str] = None,
) -> dict:
    """Hitung estimasi selesai untuk pesanan baru.

    Return: {estimated_finish, days_needed, queue_pcs, order_pcs,
             capacity_pcs_per_day, deadline_feasible}
    """
    capacity = max(int(settings.daily_capacity_pcs), 1)
    queue = active_queue_pcs(exclude_order_no)
    days_needed = max(1, math.ceil((queue + max(order_pcs, 0)) / capacity))
    estimated = _today() + timedelta(days=days_needed)

    deadline_feasible: Optional[bool] = None
    if target_deadline:
        try:
            dl = datetime.strptime(target_deadline[:10], "%Y-%m-%d").date()
            deadline_feasible = dl >= estimated
        except ValueError:
            deadline_feasible = None

    return {
        "estimated_finish": estimated.isoformat(),
        "days_needed": days_needed,
        "queue_pcs": queue,
        "order_pcs": order_pcs,
        "capacity_pcs_per_day": capacity,
        "deadline_feasible": deadline_feasible,
    }
