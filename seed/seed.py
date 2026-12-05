#!/usr/bin/env python3
"""
Seeder data dummy pricelist ke MongoDB untuk project
"Asisten WhatsApp UMKM Sablon/Konveksi".

Fungsi:
  - Membaca file JSON seed (seed_products.json, seed_rules.json)
  - Menghapus (drop) collection lama
  - Memasukkan data baru

Cara pakai:
  python seed/seed.py
  python seed/seed.py --uri mongodb://localhost:27017 --db umkm_sablon

Catatan: gunakan di luar jam operasional / sebelum demo karena melakukan drop.
"""

import argparse
import json
import os
import sys
from pathlib import Path

try:
    from pymongo import MongoClient
except ImportError:
    sys.exit("PyMongo belum terpasang. Jalankan: pip install pymongo")

# Lokasi file seed relatif terhadap skrip ini
SEED_DIR = Path(__file__).resolve().parent
PRODUCTS_FILE = SEED_DIR / "seed_products.json"
RULES_FILE = SEED_DIR / "seed_rules.json"

COLLECTIONS = {
    "products": PRODUCTS_FILE,
    "pricing_rules": RULES_FILE,
}


def load_json(path: Path) -> list:
    if not path.exists():
        sys.exit(f"File seed tidak ditemukan: {path}")
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, list):
        sys.exit(f"Format JSON tidak valid (harus array): {path}")
    return data


def main() -> None:
    parser = argparse.ArgumentParser(description="Seeder data dummy pricelist ke MongoDB")
    parser.add_argument(
        "--uri",
        default=os.getenv("MONGO_URI", "mongodb://localhost:27017"),
        help="MongoDB connection URI (default: mongodb://localhost:27017)",
    )
    parser.add_argument(
        "--db",
        default=os.getenv("MONGO_DB", "umkm_sablon"),
        help="Nama database (default: umkm_sablon)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Hanya menampilkan ringkasan tanpa menulis ke MongoDB",
    )
    args = parser.parse_args()

    # Muat semua data seed
    data = {name: load_json(path) for name, path in COLLECTIONS.items()}
    for name, items in data.items():
        print(f"[LOAD] {name}: {len(items)} dokumen")

    if args.dry_run:
        print("\n[DRY-RUN] Tidak ada data yang ditulis ke MongoDB.")
        return

    # Koneksi & tulis
    print(f"\n[CONNECT] {args.uri} -> db '{args.db}'")
    client = MongoClient(args.uri, serverSelectionTimeoutMS=5000)
    try:
        client.admin.command("ping")
    except Exception as exc:  # noqa: BLE001
        sys.exit(f"Gagal terhubung ke MongoDB: {exc}")

    db = client[args.db]
    for name, items in data.items():
        collection = db[name]
        old_count = collection.count_documents({})
        if old_count > 0:
            collection.drop()
            print(f"[DROP] collection '{name}' (menghapus {old_count} dokumen lama)")
        if items:
            collection.insert_many(items)
        new_count = collection.count_documents({})
        print(f"[INSERT] collection '{name}': {new_count} dokumen baru")

    client.close()
    print("\nSeeder selesai. Silakan verifikasi: db.products.countDocuments({active:true})")


if __name__ == "__main__":
    main()
