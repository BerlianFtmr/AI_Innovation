"""Uji akurasi tanggal LLM (hemat kuota: 1 panggilan LLM + cek deterministik gratis).

    docker exec -e PYTHONPATH=/app umkm-backend python /tmp/test_tanggal.py
"""

from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from app.config import settings
from app.db import get_collection
from app.dialog import _merge, handle_message, reset_session
from app.llm import _now_context
from app.models import SessionParams

# 1) Deterministik (TANPA LLM): konteks tanggal muncul + validasi format jalan
print("konteks:", _now_context())
p = _merge(SessionParams(), {"deadline": "besok"})  # format karangan → harus ditolak
assert not p.deadline, f"tanggal karangan lolos: {p.deadline!r}"
p2 = _merge(SessionParams(), {"deadline": "2026-12-25"})
assert p2.deadline == "2026-12-25", "tanggal valid jangan sampai ditolak"
print("validasi format deadline: PASS (karangan ditolak, YYYY-MM-DD diterima)")

# 2) Satu panggilan LLM: 'besok' harus terkonversi tepat
PHONE = "6281234500004"
besok = (
    datetime.now(ZoneInfo(settings.timezone)).date() + timedelta(days=1)
).isoformat()

try:
    reset_session(PHONE)
    r = handle_message("kak mau sablon kaos rubber, deadline-nya besok ya", PHONE)
    dl = (r.get("order") or {}).get("deadline")
    print("deadline terdeteksi:", dl, "| seharusnya:", besok)
    print("balasan:", (r.get("reply") or "")[:100].replace("\n", " "))
    assert dl == besok, f"deadline salah: {dl!r} != {besok}"
    assert not r.get("order_no"), "tidak seharusnya membuat order (param belum lengkap)"
    print("PASS: tanggal relatif 'besok' terkonversi akurat")
finally:
    reset_session(PHONE)
    get_collection("orders").delete_many({"customer_wa": PHONE})
    print("cleanup: sesi uji dihapus")
