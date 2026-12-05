"""Uji cepat: pelanggan "pesan lagi" dengan produk berbeda → order kedua dibuat.

Jalankan di dalam container backend (PYTHONPATH=/app sudah oke):
    docker exec umkm-backend python /tmp/test_reorder.py

Semua data uji dihapus di akhir (sesi + order dengan nomor HP dummy).
"""

from app.db import get_collection
from app.dialog import handle_message, reset_session

PHONE = "6281234500001"  # nomor dummy khusus uji

try:
    reset_session(PHONE)

    # 1) Order pertama — satu pesan lengkap
    r1 = handle_message(
        "halo kak, mau order kaos combed 30s, M 10 L 20, sablon rubber 1 warna, "
        "deadline 2026-12-20",
        PHONE,
    )
    print("order 1:", r1.get("order_no"), "| state:", r1.get("state"))
    print("  balasan:", (r1.get("reply") or "")[:100].replace("\n", " "))
    assert r1.get("order_no"), f"order 1 gagal dibuat: {r1.get('reply')}"

    # 2) Pesan lagi dengan produk BERBEDA → order kedua harus terbuat
    r2 = handle_message(
        "kak, sekalian mau pesan lagi ya: hoodie fleece M 5 L 5, bordir 2 warna, "
        "deadline 2026-12-28",
        PHONE,
    )
    print("order 2:", r2.get("order_no"), "| state:", r2.get("state"))
    print("  balasan:", (r2.get("reply") or "")[:100].replace("\n", " "))
    assert r2.get("order_no"), f"order 2 TIDAK dibuat (auto-reset gagal): {r2.get('reply')}"
    assert r2["order_no"] != r1["order_no"], "order 2 duplikat order 1?"

    # 3) Pesan lanjutan produk SAMA tidak boleh bikin order ketiga
    r3 = handle_message("iya kak betul itu", PHONE)
    print("order 3 (harus None):", r3.get("order_no"), "| state:", r3.get("state"))
    assert not r3.get("order_no"), "pesan lanjutan malah membuat order ketiga!"

    print("PASS: pesan lagi produk beda -> order kedua terbuat:", r2["order_no"])
finally:
    reset_session(PHONE)
    res = get_collection("orders").delete_many({"customer_wa": PHONE})
    print(f"cleanup: sesi dummy dihapus, {res.deleted_count} order uji dihapus")
