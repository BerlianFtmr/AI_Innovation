"""Uji gabungan akurasi tanggal + nama pemesan (HEMAT: 1 panggilan LLM).

Jalankan PAGI setelah reset kuota (~06:41 WIB), sebelum demo:

    docker exec -e PYTHONPATH=/app umkm-backend python /tmp/test_tanggal_nama.py
"""

from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from app.config import settings
from app.db import get_collection
from app.dialog import handle_message, reset_session

PHONE = "6281234500005"  # nomor dummy khusus uji

besok = (
    datetime.now(ZoneInfo(settings.timezone)).date() + timedelta(days=1)
).isoformat()

try:
    reset_session(PHONE)
    r = handle_message(
        "kak mau sablon KAOS-30S rubber 2 warna, M 10 L 5, deadline besok, "
        "pesannya atas nama Budi Santoso ya",
        PHONE,
    )
    order = r.get("order") or {}
    dl = order.get("deadline")
    cn = order.get("customer_name")
    print("deadline :", dl, "| seharusnya:", besok)
    print("nama     :", cn, "| seharusnya: Budi Santoso")
    print("order_no :", r.get("order_no"))
    print("balasan  :", (r.get("reply") or "")[:140].replace("\n", " "))
    assert dl == besok, f"deadline salah: {dl!r} != {besok}"
    assert cn and "budi" in cn.lower(), f"nama pemesan salah: {cn!r}"
    assert r.get("order_no"), "order seharusnya langsung terbuat (param lengkap)"
    print("PASS: tanggal 'besok' + nama pemesan akurat (1 panggilan LLM)")
finally:
    reset_session(PHONE)
    get_collection("orders").delete_many({"customer_wa": PHONE})
    print("cleanup: sesi + order uji dihapus")
