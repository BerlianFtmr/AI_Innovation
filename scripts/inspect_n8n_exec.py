import sqlite3, json

con = sqlite3.connect("/tmp/n8ndb/db.sqlite")
cur = con.cursor()

print("=== workflow_entity (active state):")
for r in cur.execute("SELECT id, name, active, versionId FROM workflow_entity").fetchall():
    print(r)

print("\n=== webhook_entity (webhook terdaftar):")
for r in cur.execute("SELECT * FROM webhook_entity").fetchall():
    print(r)

print("\n=== workflow_statistics:")
for r in cur.execute("SELECT * FROM workflow_statistics").fetchall():
    print(r)

print("\n=== execution_entity detail:")
for r in cur.execute("SELECT id, workflowId, status, mode, startedAt, stoppedAt, finished FROM execution_entity").fetchall():
    print(r)

print("\n=== execution_data (blob error exec 1):")
row = cur.execute("SELECT data FROM execution_data WHERE executionId=1").fetchone()
if row:
    try:
        d = json.loads(row[0])
        # cari error
        print(json.dumps(d, indent=1)[:4000])
    except Exception as e:
        print("parse err", e, str(row[0])[:2000])
