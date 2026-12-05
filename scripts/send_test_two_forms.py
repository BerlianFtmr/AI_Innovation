import httpx
import os
import time

key = os.environ["WAHA_API_KEY"]

tests = [
    ("self @c.us", "6285837737400@c.us"),
    ("hp2 @lid", "229286845882437@lid"),
    ("hp2 @c.us", "6285837737400@c.us".replace("6285837737400", "6285837737400")),  # placeholder
]

# HP2 asli: LID 229286845882437. Nomor PN-nya tidak kita tahu pasti, jadi hanya @lid + self.
tests = [
    ("self @c.us", "6285837737400@c.us"),
    ("hp2 @lid", "229286845882437@lid"),
]

for name, chat_id in tests:
    try:
        t0 = time.time()
        r = httpx.post(
            "http://waha:3000/api/sendText",
            headers={"X-Api-Key": key},
            json={"session": "default", "chatId": chat_id, "text": f"[tes {name}] engine sehat?"},
            timeout=25,
        )
        print(f"{name}: {r.status_code} ({time.time()-t0:.1f}s)")
    except Exception as e:
        print(f"{name}: HANG/ERR ({time.time()-t0:.1f}s) {type(e).__name__}")
