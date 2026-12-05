"""Bedah status tiap node pada satu eksekusi n8n.

Pemakaian: python inspect_exec.py <executionId>
DB salinan n8n harus ada di /tmp/n8ndb/db.sqlite (+ -wal bila ada).
"""

import json
import sqlite3
import sys

eid = int(sys.argv[1])
con = sqlite3.connect("/tmp/n8ndb/db.sqlite")
row = con.execute("SELECT data FROM execution_data WHERE executionId=?", (eid,)).fetchone()
if row is None:
    print(f"eksekusi {eid} tidak ditemukan")
    raise SystemExit
d = json.loads(row[0])


def resolve(v):
    seen = 0
    while isinstance(v, str) and v.isdigit() and int(v) < len(d) and seen < 30:
        v = d[int(v)]
        seen += 1
    return v


def deep(obj):
    obj = resolve(obj)
    if isinstance(obj, dict):
        return {k: deep(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [deep(v) for v in obj]
    return obj


for item in d:
    obj = resolve(item)
    if isinstance(obj, dict) and "runData" in obj:
        run = deep(obj["runData"])
        for name, entries in run.items():
            e = entries[0] if isinstance(entries, list) and entries else {}
            err = e.get("error")
            if err:
                print(f"[{name}] ERROR: {str(err)[:400]}")
            else:
                snippet = ""
                try:
                    j = e["data"]["main"][0][0]["json"]
                    snippet = json.dumps(j, ensure_ascii=False)[:200]
                except Exception:
                    pass
                print(f"[{name}] ok {snippet}")
        break
