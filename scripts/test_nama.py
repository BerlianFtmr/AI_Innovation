"""Uji fitur nama pelanggan TANPA LLM (0 kuota).

    docker exec -e PYTHONPATH=/app umkm-backend python /tmp/test_nama.py
"""

from app.db import get_collection
from app.dialog import _merge, _missing
from app.invoice import generate_invoice
from app.models import QuoteLineIn, SessionParams
from app.orders import create_order_document, load_products

TEST_WA = "6281234500009"  # nomor dummy khusus uji

# 1) merge menerima nama
p = _merge(SessionParams(), {"customer_name": "Budi Santoso"})
assert p.customer_name == "Budi Santoso", p.customer_name

# 2) nilai kosong / null ditolak (jangan sampai nama jadi string "null")
p2 = _merge(SessionParams(), {"customer_name": "   "})
assert p2.customer_name is None, p2.customer_name
p2 = _merge(SessionParams(), {"customer_name": "null"})
assert p2.customer_name is None, p2.customer_name

# 3) nama kepanjangan dipotong 60 karakter
p3 = _merge(SessionParams(), {"customer_name": "x" * 100})
assert len(p3.customer_name) == 60, len(p3.customer_name)

# 4) _missing menandai nama yang belum ada
m = _missing(
    SessionParams(
        product_sku="X", sizes={"M": 1}, color_count=1,
        print_type="rubber", deadline="2026-12-20",
    )
)
assert "customer_name" in m, m

# 5) semua lengkap (dengan nama) → tidak ada yang kurang
p4 = SessionParams(
    customer_name="Budi", product_sku="X", sizes={"M": 1},
    color_count=1, print_type="rubber", deadline="2026-12-20",
)
assert _missing(p4) == [], _missing(p4)

# 6) nama mengalir ke dokumen order + nota PDF
sku = sorted(load_products())[0]
doc = create_order_document(
    customer_wa=TEST_WA,
    customer_name="Budi Santoso",
    lines=[
        QuoteLineIn(
            product_id=sku, size_breakdown={"M": 5},
            color_count=2, print_type="rubber",
        )
    ],
    target_deadline="2026-12-20",
    start_status="new",
)
assert doc["customer_name"] == "Budi Santoso", doc.get("customer_name")
inv = generate_invoice(doc)
import os  # noqa: E402

assert os.path.exists(inv["invoice_pdf"]), "PDF nota tidak dibuat"

# cleanup: order uji dihapus
get_collection("orders").delete_many({"customer_wa": TEST_WA})
print("PASS: nama pelanggan → sesi → order → nota PDF (0 kuota terpakai)")
