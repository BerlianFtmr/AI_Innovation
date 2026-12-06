"""Perakitan order (service) — dipakai routes.py (REST) dan dialog.py (bot WhatsApp).

Sesuai PRD/SRS terbaru:
  - Order baru dibuat dengan status `new` + `is_seen=False` — muncul di menu
    "Pesanan Masuk" dashboard dengan tanda unread (FR-09.4).
  - File desain bersifat OPSIONAL (media lampiran, FR-12) — tidak lagi wajib.
  - Harga dihitung pricing engine: jumlah × harga/pcs + biaya sablon (FR-06).
  - Estimasi tanggal selesai dihitung dari kapasitas harian + antrean pesanan
    aktif + deadline pelanggan (FR-07).
"""

from datetime import datetime
from typing import List, Optional

from app.db import get_collection
from app.estimation import estimate_completion
from app.models import (
    DesignFile,
    Order,
    OrderItem,
    PaymentRecord,
    PricingRule,
    Product,
    QuoteRequest,
    TimelineEvent,
)
from app.pricing import compute_quote


# ---------------------------------------------------------------
# Loader katalog & aturan harga
# ---------------------------------------------------------------
def load_products() -> dict:
    """Muat semua produk aktif, keyed by sku."""
    lookup = {}
    for doc in get_collection("products").find({"active": True}):
        p = Product(**{k: v for k, v in doc.items() if k != "_id"})
        lookup[p.sku] = p
    return lookup


def load_rules() -> List[PricingRule]:
    """Muat semua aturan harga aktif."""
    return [
        PricingRule(**{k: v for k, v in d.items() if k != "_id"})
        for d in get_collection("pricing_rules").find({"active": True})
    ]


# ---------------------------------------------------------------
# Perakitan order
# ---------------------------------------------------------------
class CreateOrderBody(QuoteRequest):
    customer_wa: str
    customer_name: str = ""
    design_files: List[DesignFile] = []
    design_notes: str = ""
    target_deadline: Optional[str] = None


def _next_order_no() -> str:
    today = datetime.utcnow().strftime("%Y%m%d")
    # Urutan = MAX nomor hari ini + 1 (BUKAN count_documents): order uji/lama
    # yang terhapus membuat hitungan mundur dan nomor baru menabrak dokumen
    # yang masih ada (E11000 dup key — terjadi nyata 6 Des 2026). Nomor
    # zero-padded 3 digit, jadi sort leksikografis = sort numerik (s.d. 999).
    last = (
        get_collection("orders")
        .find(
            {"order_no": {"$regex": f"^ORD-{today}-\\d+$"}},
            {"order_no": 1, "_id": 0},
        )
        .sort("order_no", -1)
        .limit(1)
    )
    last_no = next(iter(last), None)
    seq = int(last_no["order_no"].rsplit("-", 1)[1]) + 1 if last_no else 1
    return f"ORD-{today}-{seq:03d}"


def create_order_document(
    *,
    customer_wa: str,
    lines,
    lead_days: Optional[int] = None,
    customer_name: str = "",
    design_files: Optional[List[DesignFile]] = None,
    design_notes: str = "",
    design_deferred: bool = False,
    target_deadline: Optional[str] = None,
    start_status: str = "new",
) -> dict:
    """Hitung harga + estimasi, rakit order, simpan ke MongoDB (status `new`).

    Raise ValueError bila parameter tidak valid.
    """
    quote_out = compute_quote(lines, load_rules(), load_products(), lead_days)

    # Bangun OrderItem dari hasil quote
    items: List[OrderItem] = []
    for line, ql in zip(lines, quote_out.lines):
        items.append(
            OrderItem(
                product_id=ql.product_id,
                product_name=ql.product_name,
                size_breakdown=line.size_breakdown,
                print_type=line.print_type,
                color_count=line.color_count,
                unit_price=ql.unit_price,
                line_total=ql.line_total,
            )
        )

    # Estimasi selesai: kapasitas harian + antrean aktif + deadline (FR-07)
    total_pcs = sum(sum(l.size_breakdown.values()) for l in lines if l.size_breakdown)
    estimate = estimate_completion(total_pcs, target_deadline)

    order = Order(
        order_no=_next_order_no(),
        customer_wa=customer_wa,
        customer_name=customer_name,
        status=start_status,
        is_seen=False,
        items=items,
        total_amount=quote_out.total,
        design_files=design_files or [],
        design_notes=design_notes,
        design_deferred=design_deferred,
        target_deadline=target_deadline,
        estimated_finish=estimate["estimated_finish"],
        deadline_feasible=estimate["deadline_feasible"],
        payments=PaymentRecord(),
        timeline=[TimelineEvent(status=start_status, at=datetime.utcnow(), by="system")],
    )

    col = get_collection("orders")
    col.insert_one(order.model_dump())
    doc = col.find_one({"order_no": order.order_no})
    # Info estimasi ikut dikembalikan untuk balasan bot (tidak tersimpan di DB)
    doc["_estimate_info"] = estimate
    return doc
