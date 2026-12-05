import httpx
import os

key = os.environ["WAHA_API_KEY"]
try:
    r = httpx.post(
        "http://waha:3000/api/sendText",
        headers={"X-Api-Key": key},
        json={
            "session": "default",
            "chatId": "6285837737400@c.us",
            "text": "[AI-UMKM] bot siap diuji - silakan kirim pesan / gambar desain",
        },
        timeout=20,
    )
    print("tes kirim:", r.status_code)
except Exception as e:
    print("tes kirim HANG/ERR:", type(e).__name__)
