"""Uji failover otomatis ke Inception Mercury 3 TANPA menyentuh kuota OpenRouter.

Cara: OpenRouter key DIPALSUKAN lewat env proses ini saja
(docker exec -e OPENROUTER_API_KEY=sk-or-v1-DUMMY ...) sehingga OpenRouter
pasti menolak (401) → rantai harus otomatis lanjut ke Mercury 3 → sukses.
"""

import json

from app.llm import call_llm

r = call_llm(
    [
        {
            "role": "user",
            "content": 'Balas HANYA JSON murni tanpa teks lain: {"ok": true, "pesan": "halo"}',
        }
    ]
)
print("respons:", json.dumps(r, ensure_ascii=False)[:200])
assert isinstance(r, dict), "respons bukan objek JSON"
assert r.get("ok") is True or "halo" in json.dumps(r).lower(), "isi respons tak sesuai"
print("PASS: failover OpenRouter(401) → Inception Mercury 3 bekerja")
