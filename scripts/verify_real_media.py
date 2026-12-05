import json

import httpx
from app.db import get_collection

for s in (
    get_collection("chat_sessions")
    .find({"design_files.0": {"$exists": True}})
    .sort("updated_at", -1)
    .limit(2)
):
    s.pop("_id", None)
    dfs = [
        {k: d.get(k) for k in ("filename", "mime", "size_bytes", "url", "status", "note")}
        for d in s.get("design_files", [])
    ]
    print(
        json.dumps(
            {
                "phone": s.get("wa_phone"),
                "state": s.get("state"),
                "order": s.get("last_order_no"),
                "design_files": dfs,
            },
            ensure_ascii=False,
            indent=1,
        )[:900]
    )

r = httpx.get("http://localhost:8000/api/designs/e75c46ba7e60.jpg", timeout=15)
print("serve file:", r.status_code, r.headers.get("content-type"), len(r.content), "bytes")
