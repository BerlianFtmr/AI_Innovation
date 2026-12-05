import httpx
import os

base = os.environ.get("WAHA_BASE", "http://waha:3000")
h = {"X-Api-Key": os.environ["WAHA_API_KEY"]}

with httpx.Client(base_url=base, timeout=30, headers=h) as c:
    r = c.post("/api/sessions/default/start")
    print("start:", r.status_code, r.text[:200])

    for i in range(6):
        import time

        time.sleep(5)
        s = c.get("/api/sessions/default").json()
        print(f"status: {s.get('status')}")

    # Ambil QR (PNG)
    r = c.get("/api/default/auth/qr")
    print("qr:", r.status_code, r.headers.get("content-type"), len(r.content), "bytes")
    if r.status_code == 200 and "image" in (r.headers.get("content-type") or ""):
        with open("/tmp/qr-waha.png", "wb") as f:
            f.write(r.content)
        print("QR tersimpan: /tmp/qr-waha.png")
    else:
        print("qr body:", r.text[:200])
