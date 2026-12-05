#!/usr/bin/env python3
"""Audit keamanan cepat untuk project Umblonsi.

Jalankan dari root project:
    python backend/audit_security.py

Memeriksa hal-hal dasar agar aman untuk demo.
"""

import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENV = ROOT / ".env"
GITIGNORE = ROOT / ".gitignore"

PASS = "PASS"
WARN = "WARN"
FAIL = "FAIL"


def check(ok: bool, label: str, detail: str = ""):
    status = PASS if ok else FAIL
    print(f"[{status}] {label}" + (f" — {detail}" if detail else ""))


def warn(ok: bool, label: str, detail: str = ""):
    status = PASS if ok else WARN
    print(f"[{status}] {label}" + (f" — {detail}" if detail else ""))


def main():
    print("=" * 60)
    print("  AUDIT KEAMANAN — AI-UMKM")
    print("=" * 60)

    # 1. .env ada
    env_exists = ENV.exists()
    check(env_exists, ".env ditemukan")
    if not env_exists:
        print("  -> Salin .env.example menjadi .env dan isi.")
        return

    env_text = ENV.read_text(encoding="utf-8")

    # 2. OpenRouter key terisi (bukan placeholder)
    mo = re.search(r"OPENROUTER_API_KEY\s*=\s*(\S+)", env_text)
    key = mo.group(1) if mo else ""
    has_real_key = key.startswith("sk-or-v1-") and len(key) > 20
    check(has_real_key, "OpenRouter key terisi & berformat valid")

    # 3. .gitignore melindungi .env
    gi = GITIGNORE.read_text(encoding="utf-8") if GITIGNORE.exists() else ""
    gi_protects = ".env" in gi and "!.env.example" in gi
    check(gi_protects, ".gitignore melindungi .env (kecuali .env.example)")

    # 4. MongoDB pakai auth (URI berisi user/pass)
    mongo_uri = ""
    m = re.search(r"MONGO_INITDB_ROOT_USERNAME\s*=\s*(\S+)", env_text)
    p = re.search(r"MONGO_INITDB_ROOT_PASSWORD\s*=\s*(\S+)", env_text)
    has_mongo_auth = bool(m and p and m.group(1) and p.group(1))
    check(has_mongo_auth, "MongoDB pakai username & password")

    # 5. WAHA API key terisi
    wk = re.search(r"WAHA_API_KEY\s*=\s*(\S+)", env_text)
    check(bool(wk and wk.group(1)), "WAHA_API_KEY terisi")

    # 6. Password tidak trivial (peringatan)
    weak = []
    for var, val_pattern in [
        ("MONGO_INITDB_ROOT_PASSWORD", r"MONGO_INITDB_ROOT_PASSWORD\s*=\s*(\S+)"),
        ("WAHA_DASHBOARD_PASSWORD", r"WAHA_DASHBOARD_PASSWORD\s*=\s*(\S+)"),
    ]:
        mm = re.search(val_pattern, env_text)
        if mm:
            val = mm.group(1)
            if len(val) < 8 or val.lower() in ("password", "admin", "db_mongo", "password_waha"):
                weak.append(var)
    warn(not weak, "Password tidak trivial (>=8 karakter)", f"lemah: {weak}" if weak else "")

    # 7. Port MongoDB tidak perlu di-expose permanen (informasi)
    print("\n[INFO] MongoDB di-expose pada 27017 (untuk akses lokal/seeder).")
    print("[INFO] Untuk produksi, lepaskan mapping port publik MongoDB & WAHA/n8n.")

    print("\n" + "=" * 60)
    print("  Selesai. Lihat kotak FAIL/WARN untuk perbaikan.")
    print("=" * 60)


if __name__ == "__main__":
    main()
