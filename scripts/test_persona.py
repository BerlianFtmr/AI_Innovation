"""Uji persona: bot harus memperkenalkan diri sebagai AI-UMKM, bukan Sablonsi."""

from app.dialog import handle_message, reset_session
from app.db import get_collection

PHONE = "6281234500002"  # nomor dummy khusus uji

try:
    reset_session(PHONE)
    r = handle_message("halo, kamu ini siapa ya? bot apa namamu?", PHONE)
    print("balasan:", (r.get("reply") or "")[:200])
    low = (r.get("reply") or "").lower()
    assert "sablonsi" not in low, "MASIH menyebut Sablonsi!"
    assert "ai-umkm" in low or "ai umkm" in low, "tidak menyebut AI-UMKM"
    print("PASS: persona = AI-UMKM")
finally:
    reset_session(PHONE)
    get_collection("orders").delete_many({"customer_wa": PHONE})
    print("cleanup: sesi + order uji dihapus")
