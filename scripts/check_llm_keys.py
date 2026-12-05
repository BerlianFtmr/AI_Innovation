"""Cek hidup/mati tiap API key LLM (buat pagi demo).

OpenRouter: key utama + OPENROUTER_API_KEYS (dipisah koma) — tiap key dicoba
1 panggilan mini. Inception Mercury: dicek lewat GET /v1/models (0 token).

    docker exec -e PYTHONPATH=/app umkm-backend python /tmp/check_llm_keys.py
"""

import httpx

from app.config import settings
from app.llm import INCEPTION_URL, _api_keys

MODEL = settings.llm_model


def main() -> None:
    keys = _api_keys()
    print(f"OpenRouter | model: {MODEL} | jumlah key: {len(keys)}")
    for i, key in enumerate(keys, start=1):
        tail = key[-4:]
        try:
            r = httpx.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={"Authorization": f"Bearer {key}"},
                json={
                    "model": MODEL,
                    "messages": [{"role": "user", "content": "balas satu kata: ok"}],
                },
                timeout=25,
            )
            if r.status_code == 200:
                print(f"openrouter key #{i} (…{tail}): HIDUP ✅")
            elif r.status_code == 429:
                print(f"openrouter key #{i} (…{tail}): KENA LIMIT ⛔")
            else:
                print(f"openrouter key #{i} (…{tail}): HTTP {r.status_code} ⚠️ {r.text[:80]}")
        except Exception as e:
            print(f"openrouter key #{i} (…{tail}): GAGAL {type(e).__name__}: {e}")

    inc = (settings.inception_api_key or "").strip()
    if inc:
        try:
            r = httpx.get(
                f"{INCEPTION_URL.rsplit('/', 1)[0]}/models",
                headers={"Authorization": f"Bearer {inc}"},
                timeout=25,
            )
            tail = inc[-4:]
            if r.status_code == 200:
                print(f"inception {settings.inception_model} (…{tail}): HIDUP ✅ (0 token terpakai)")
            elif r.status_code == 401:
                print(f"inception {settings.inception_model} (…{tail}): KEY DITOLAK ⛔ 401")
            else:
                print(f"inception {settings.inception_model} (…{tail}): HTTP {r.status_code} ⚠️ {r.text[:80]}")
        except Exception as e:
            print(f"inception: GAGAL {type(e).__name__}: {e}")
    else:
        print("inception: tidak diisi (provider cadangan nonaktif)")


main()
