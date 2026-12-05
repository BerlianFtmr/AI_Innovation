"""Lihat isi respons mentah dari tiap endpoint LLM (kenapa content kosong?)."""

import json

import httpx

from app.config import settings
from app.llm import INCEPTION_URL, OPENROUTER_URL, _api_keys


def test_openrouter(i: int, key: str) -> None:
    try:
        r = httpx.post(
            OPENROUTER_URL,
            headers={"Authorization": f"Bearer {key}"},
            json={
                "model": settings.llm_model,
                "messages": [{"role": "user", "content": "balas satu kata: halo"}],
            },
            timeout=25,
        )
        print(f"=== openrouter key #{i}: HTTP {r.status_code}")
        try:
            print(json.dumps(r.json(), ensure_ascii=False)[:800])
        except Exception:
            print("body bukan JSON:", r.text[:300])
    except Exception as e:
        print(f"=== openrouter key #{i}: EXC {type(e).__name__}: {e}")


def test_inception(key: str) -> None:
    try:
        r = httpx.post(
            settings.inception_base_url or INCEPTION_URL,
            headers={"Authorization": f"Bearer {key}"},
            json={
                "model": settings.inception_model,
                "messages": [{"role": "user", "content": "balas satu kata: halo"}],
            },
            timeout=25,
        )
        print(f"=== inception {settings.inception_model}: HTTP {r.status_code}")
        try:
            print(json.dumps(r.json(), ensure_ascii=False)[:800])
        except Exception:
            print("body bukan JSON:", r.text[:300])
    except Exception as e:
        print(f"=== inception: EXC {type(e).__name__}: {e}")


for i, key in enumerate(_api_keys(), start=1):
    test_openrouter(i, key)

if (settings.inception_api_key or "").strip():
    test_inception(settings.inception_api_key.strip())
