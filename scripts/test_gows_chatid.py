import httpx
import os

key = os.environ["WAHA_API_KEY"]

tests = [
    ("ke @lid (dugaan 500)", "229286845882437@lid"),
    ("ke SenderAlt @s.whatsapp.net", "6288227388618@s.whatsapp.net"),
]

for name, chat_id in tests:
    try:
        r = httpx.post(
            "http://waha:3000/api/sendText",
            headers={"X-Api-Key": key},
            json={
                "session": "default",
                "chatId": chat_id,
                "text": f"TES-B via {name}: kalau ini muncul di HP ian, fix berhasil!",
            },
            timeout=25,
        )
        print(f"{name}: {r.status_code} {r.text[:120]}")
    except Exception as e:
        print(f"{name}: ERR {type(e).__name__}")
