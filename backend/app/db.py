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
    # Nota publik /pay/{token}: lookup token O(1). Partial-unique HANYA untuk
    # token non-kosong — order belum di-ACC menyimpan token "" (default
    # PaymentRecord), dan sparse saja TIDAK mengecualikannya (token "" tetap
    # terindeks) sehingga dua order "baru" beruntun bertabrakan → order kedua
    # gagal dibuat (DuplicateKeyError, bug terungkap 6 Des 2026 saat uji desain).
    _orders = get_collection("orders")
    if "payments.token_1" in _orders.index_information():
        _orders.drop_index("payments.token_1")  # versi sparse lama → ganti partial
    _orders.create_index(
        "payments.token",
        unique=True,
        partialFilterExpression={"payments.token": {"$exists": True, "$gt": ""}},
    )
    get_collection("customers").create_index("wa_phone", unique=True)
    # Sesi dialog: unik per nomor WA + dilupakan otomatis setelah 6 jam diam
    get_collection("chat_sessions").create_index("wa_phone", unique=True)
    get_collection("chat_sessions").create_index(
        "updated_at", expireAfterSeconds=CHAT_SESSION_TTL
    )
