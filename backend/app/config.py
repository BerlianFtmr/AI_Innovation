"""Konfigurasi backend via environment variables (pydantic-settings)."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # MongoDB
    mongo_uri: str = "mongodb://localhost:27017/umkm_sablon"
    mongo_db: str = "umkm_sablon"

    # LLM (OpenRouter)
    openrouter_api_key: str = ""
    # Key cadangan (dipisah koma) — failover otomatis bila key utama kena limit
    openrouter_api_keys: str = ""
    llm_model: str = "nvidia/nemotron-3-ultra"

    # Provider cadangan: Inception Labs Mercury (OpenAI-compatible).
    # Dipakai otomatis bila SEMUA key OpenRouter kena limit. Catatan: layanan
    # Mercury dijadwalkan berhenti 28 Des 2026 (aman untuk demo 6 Des).
    inception_api_key: str = ""
    inception_base_url: str = "https://api.inceptionlabs.ai/v1/chat/completions"
    inception_model: str = "mercury-3"

    # WAHA
    waha_base_url: str = "http://localhost:3000"
    waha_api_key: str = ""
    waha_session: str = "default"

    # Estimasi produksi (FR-07): kapasitas harian + zona waktu
    daily_capacity_pcs: int = 200
    timezone: str = "Asia/Jakarta"

    # Notifikasi owner (FR-14.2) — nomor WA owner (format 628xxx)
    owner_wa: str = ""

    # Retensi file fisik (nota PDF / QRIS / desain) dalam hari — 0 = nonaktif.
    # Data order tetap tersimpan di MongoDB; yang dibersihkan hanya file lamanya.
    retention_days: int = 30

    # Invoice/Nota PDF (FR-13)
    invoice_dir: str = "/app/data/invoices"
    # File desain pelanggan (FR-12)
    design_dir: str = "/app/data/designs"
    backend_base_url: str = "http://backend:8000"  # URL backend yang bisa diakses WAHA
    shop_name: str = "AI-UMKM"
    shop_phone: str = ""

    # CORS untuk dashboard admin/frontend (dipisah koma, mis. http://localhost:3000)
    cors_origins: str = "http://localhost:3000,http://localhost:5173"


settings = Settings()
