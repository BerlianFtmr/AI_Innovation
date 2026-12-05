# ============================================================
# Backend — Asisten WhatsApp UMKM Sablon/Konveksi
# FastAPI (domain service + LLM gateway)
# ============================================================
FROM python:3.11-slim

# Hindari penulisan bytecode & buffering output
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Install dependencies dulu (cache layer)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Salin kode aplikasi
COPY . .

# Jalankan server uvicorn
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
