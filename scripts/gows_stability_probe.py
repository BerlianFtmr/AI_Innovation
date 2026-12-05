import httpx
import os
import time

key = os.environ["WAHA_API_KEY"]

results = []
for i in range(1, 11):
    t0 = time.time()
    try:
        r = httpx.post(
            "http://waha:3000/api/sendText",
            headers={"X-Api-Key": key},
            json={
                "session": "default",
                "chatId": "6285837737400@c.us",
                "text": f"GOWS-tes {i} ({time.strftime('%H:%M:%S')})",
            },
            timeout=25,
        )
        results.append(f"kirim {i}: {r.status_code} ({time.time()-t0:.1f}s)")
    except Exception as e:
        results.append(f"kirim {i}: HANG ({time.time()-t0:.1f}s) {type(e).__name__}")
    print(results[-1], flush=True)
    if i < 10:
        time.sleep(60)
print("\n".join(results))
