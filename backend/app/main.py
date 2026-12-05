"""
Backend FastAPI — Asisten WhatsApp UMKM Sablon/Konveksi.

Peran (sesuai arsitektur):
  - Domain service satu-satunya yang memanggil LLM (OpenRouter).
  - Menghitung harga dari katalog & pricing rules (gantiable).
  - Merakit order terstruktur, validasi parameter wajib, ETA.
  - Fallback/escalation ke call center.
  - API untuk web app admin (Next.js).
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo import MongoClient

from app.config import settings
from app.db import ensure_indexes, get_client
from app.designs import router as designs_router
from app.routes import router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Pastikan koneksi & index siap saat startup
    try:
        get_client().admin.command("ping")
        ensure_indexes()
    except Exception:  # noqa: BLE001
        # Jangan crash saat startup; /health akan melaporkan status degraded.
        pass
    # Retensi file pelanggan (best-effort): bersihkan file desain lama tiap 24 jam
    # supaya volume design_data tidak membengkak (nota = halaman web, tanpa file).
    try:
        from app.retention import start_retention_loop

        start_retention_loop()
    except Exception:  # noqa: BLE001
        pass
    yield
    get_client().close()


app = FastAPI(title="UMKM Sablon — Backend", version="0.2.0", lifespan=lifespan)

# CORS: izinkan dashboard admin/frontend (daftar origin di CORS_ORIGINS, dipisah koma)
_origins = [o.strip() for o in (settings.cors_origins or "").split(",") if o.strip()]
if _origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

app.include_router(router)
app.include_router(designs_router)


@app.get("/")
def root():
    return {
        "service": "umkm-sablon-backend",
        "status": "running",
        "docs": "/docs",
        "health": "/health",
        "api": "/api",
    }


@app.get("/health")
def health():
    """Health check: pastikan service hidup & MongoDB bisa dihubungi."""
    db_ok = False
    db_error = None
    try:
        client = get_client()
        client.admin.command("ping")
        db_ok = True
    except Exception as exc:  # noqa: BLE001
        db_error = str(exc)

    return JSONResponse(
        status_code=200 if db_ok else 503,
        content={
            "status": "ok" if db_ok else "degraded",
            "mongo": "connected" if db_ok else f"error: {db_error}",
            "model": settings.llm_model,
        },
    )
