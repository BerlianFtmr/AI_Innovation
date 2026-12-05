"""Uji cepat LLM gateway (OpenRouter) — jalankan dari root project:

    python backend/test_llm.py
"""

from app.llm import process_message

TEST_CASES = [
    "Halo kak, sablon kaos di sini?"
    "Saya pesan kaos 24s ukuran L 20 pcs, 2 warna, deadline seminggu. Desain menyusul ya.",
    "Berapa sih harga tote bag canvas untuk 100 pcs?",
]

if __name__ == "__main__":
    for text in TEST_CASES:
        print("=" * 60)
        print("PESAN  :", text)
        result = process_message(text)
        print("INTENT :", result.get("intent"))
        print("REPLY  :", result.get("reply"))
        print("ORDER   :", result.get("order"))
        if result.get("escalated"):
            print("[!] FALLBACK ESCALATION terpicu")
