"""Diagnosa langsung LLM gateway — tampilkan error asli (tanpa fallback)."""

import json
import traceback

from app.llm import call_llm

try:
    r = call_llm([{"role": "user", "content": "jawab satu kata: halo"}])
    print("OK:", json.dumps(r, ensure_ascii=False)[:200])
except Exception:
    traceback.print_exc()
