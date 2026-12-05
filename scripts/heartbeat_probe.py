import httpx
import os
import time

key = os.environ["WAHA_API_KEY"]

for i in range(1, 5):
    time.sleep(120)
    t0 = time.time()
    try:
        r = httpx.post(
            "http://waha:3000/api/sendText",
            headers={"X-Api-Key": key},
            json={
                "session": "default",
                "chatId": "6285837737400@c.us",
                "text": f"heartbeat {i} (menit ke-{i*2})",
            },
            timeout=25,
        )
        print(f"menit {i*2}: {r.status_code} ({time.time()-t0:.1f}s)", flush=True)
    except Exception:
        print(f"menit {i*2}: HANG ({time.time()-t0:.1f}s)", flush=True)
