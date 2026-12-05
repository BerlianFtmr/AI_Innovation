"""Helper koneksi MongoDB (singleton mongo)."""

from pymongo import MongoClient
from pymongo.collection import Collection

from app.config import settings

# Sesi dialog dilupakan otomatis setelah 6 jam tanpa aktivitas (TTL index)
CHAT_SESSION_TTL = 6 * 3600

_client: MongoClient | None = None


def get_client() -> MongoClient:
    global _client
    if _client is None:
        _client = MongoClient(settings.mongo_uri, serverSelectionTimeoutMS=5000)
    return _client


def get_collection(name: str) -> Collection:
    return get_client()[settings.mongo_db][name]


def ensure_indexes() -> None:
    """Buat index penting (dipanggil saat startup)."""
    get_collection("products").create_index("sku", unique=True)
    get_collection("orders").create_index("order_no", unique=True)
    get_collection("orders").create_index([("status", 1), ("created_at", -1)])
    # Menu "Pesanan Masuk": order belum dilihat owner (FR-09.4)
    get_collection("orders").create_index([("is_seen", 1), ("created_at", -1)])
    # Nota publik /pay/{token}: lookup token O(1). Sparse = dokumen tanpa token
    # (order belum di-ACC) tidak diindeks agar tetap lolos validasi unique.
    get_collection("orders").create_index("payments.token", unique=True, sparse=True)
    get_collection("customers").create_index("wa_phone", unique=True)
    # Sesi dialog: unik per nomor WA + dilupakan otomatis setelah 6 jam diam
    get_collection("chat_sessions").create_index("wa_phone", unique=True)
    get_collection("chat_sessions").create_index(
        "updated_at", expireAfterSeconds=CHAT_SESSION_TTL
    )
