"""Cek struktur prompt final TANPA memanggil LLM (0 kuota)."""

from app.llm import SYSTEM_PROMPT, _catalog_context, _now_context

system = _now_context() + "\n\n" + SYSTEM_PROMPT.replace("{katalog}", _catalog_context())

assert "TANGGAL & JAM SEKARANG" in system, "konteks tanggal tidak tersuntik!"
assert "besok" in system and "YYYY-MM-DD" in system, "aturan konversi deadline hilang!"
assert "customer_name" in system, "ekstraksi nama pemesan tidak ada di prompt!"
assert "KATALOG PRODUK" in system and "(katalog kosong)" not in system, "katalog kosong!"

print(system[:340])
print("...")
print(f"prompt utuh tersusun: {len(system)} karakter — struktur OK (0 kuota terpakai)")
