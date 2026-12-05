import httpx
import os

base = os.environ.get("WAHA_BASE", "http://waha:3000")
h = {"X-Api-Key": os.environ["WAHA_API_KEY"]}

with httpx.Client(base_url=base, timeout=30, headers=h) as c:
    for label, method, path, body in [
        ("create POST /api/sessions/", "post", "/api/sessions/", {"name": "default"}),
        ("start GET /api/sessions/start/default", "get", "/api/sessions/start/default", None),
    ]:
        try:
            if method == "post":
                r = c.post(path, json=body)
            else:
                r = c.get(path)
            print(f"{label}: {r.status_code} {r.text[:220]}")
        except Exception as e:
            print(f"{label}: ERR {type(e).__name__} {e}")

    r = c.get("/api/sessions")
    print("list:", r.status_code, r.text[:300])
