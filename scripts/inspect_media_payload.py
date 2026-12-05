import json
import sqlite3

con = sqlite3.connect("/tmp/n8ndb/db.sqlite")
cur = con.cursor()
row = cur.execute("SELECT data FROM execution_data WHERE executionId=37").fetchone()
d = json.loads(row[0])


def resolve(v, depth=0):
    seen = 0
    while isinstance(v, str) and v.isdigit() and int(v) < len(d) and seen < 30:
        v = d[int(v)]
        seen += 1
    return v


def deep(obj, depth=0):
    obj = resolve(obj)
    if depth > 25:
        return "..."
    if isinstance(obj, dict):
        return {k: deep(v, depth + 1) for k, v in obj.items()}
    if isinstance(obj, list):
        return [deep(v, depth + 1) for v in obj]
    return obj


for item in d:
    obj = resolve(item)
    if isinstance(obj, dict) and "runData" in obj:
        run = deep(obj["runData"])
        for name in ("Kirim Balasan via WAHA", "Proses ke Backend (LLM)"):
            node = run.get(name)
            if node:
                out = node[0].get("data", {})
                try:
                    j = out["main"][0][0]["json"]
                    print(f"=== OUTPUT {name} ===")
                    print(json.dumps(j, ensure_ascii=False, indent=1)[:1200])
                except Exception as e:
                    print(f"{name}: out parse err {e}")
        break
