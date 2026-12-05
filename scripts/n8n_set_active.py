"""Kelola status aktif workflow n8n lewat salinan database-nya.

Pemakaian:
  python n8n_set_active.py list            -> daftar workflow + status aktif
  python n8n_set_active.py activate <id>   -> nonaktifkan SEMUA, aktifkan <id>
  python n8n_set_active.py webhooks        -> daftar webhook terdaftar

DB salinan dipasang di /tmp/n8ndb/db.sqlite (beserta -wal/-shm bila ada).
"""

import sqlite3
import sys

DB = "/tmp/n8ndb/db.sqlite"
mode = sys.argv[1] if len(sys.argv) > 1 else "list"

con = sqlite3.connect(DB)
cur = con.cursor()

if mode == "list":
    for r in cur.execute("SELECT id, active, name FROM workflow_entity ORDER BY name, id"):
        print(r)

elif mode == "activate":
    target = sys.argv[2]
    cur.execute("UPDATE workflow_entity SET active = 0")
    cur.execute("UPDATE workflow_entity SET active = 1 WHERE id = ?", (target,))
    con.commit()
    for r in cur.execute("SELECT id, active FROM workflow_entity ORDER BY name, id"):
        print(r)
    con.close()  # koneksi terakhir -> wal di-checkpoint otomatis
    # kosongkan salinan wal/shm (0 byte = valid untuk sqlite) supaya aman
    # ditimpa balik ke container n8n tanpa memunculkan recovery usang
    for suffix in ("-wal", "-shm"):
        with open(DB + suffix, "wb"):
            pass
    print("salinan wal/shm dikosongkan")

elif mode == "webhooks":
    cols = [c[1] for c in cur.execute("PRAGMA table_info(webhook_entity)")]
    print("kolom:", cols)
    for r in cur.execute("SELECT workflowId, method, webhookPath FROM webhook_entity"):
        print(r)

con.close()
