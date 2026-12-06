# ≡ƒºó UMKM-ASIST ΓÇö Asisten WhatsApp Pesanan Sablon (AI-Powered)

> **Asisten WhatsApp berbasis AI/LLM yang menjadi "resepsionis" pesanan untuk UMKM sablon/konveksi.**
> Bot menangani percakapan pelanggan (konsultasi & pemesanan), menyusun pesanan terstruktur, dan meneruskannya ke dashboard admin untuk disetujui ΓÇö sehingga pemilik usaha fokus produksi, bukan membalas chat.

**Event:** Jogja AI Innovation Sprint 2026 (Telkom AI Connect ├ù Danantara) ┬╖ Tantangan #1: Asisten Pesanan WhatsApp ┬╖ Tim: 3 orang

---

## ≡ƒôæ Daftar Isi

- [Latar Belakang Masalah](#-latar-belakang-masalah)
- [Solusi & Alur Sistem](#-solusi--alur-sistem)
- [Arsitektur & Tech Stack](#∩╕Å-arsitektur--tech-stack)
- [Status Pesanan & Pembayaran](#-status-pesanan--pembayaran)
- [Fitur Utama](#-fitur-utama)
- [Menjalankan dengan Docker](#-menjalankan-dengan-docker)
- [Konfigurasi Environment](#∩╕Å-konfigurasi-environment)
- [Seeder Data (Katalog & Harga)](#-seeder-data-katalog--harga)
- [Setup n8n & WAHA](#∩╕Å-setup-n8n--waha)
- [REST API Backend](#-rest-api-backend)
- [Struktur Project](#-struktur-project)
- [Dokumentasi Terkait](#-dokumentasi-terkait)
- [Roadmap](#-roadmap)

---

## ≡ƒÿ⌐ Latar Belakang Masalah

Pemilik UMKM sablon menghabiskan banyak waktu untuk administrasi:

- ≡ƒÆ¼ Membalas puluhan chat WhatsApp dengan pertanyaan berulang (harga, jenis kain, jenis cat sablon).
- Γ£ì∩╕Å Mencatat pesanan secara manual ΓåÆ sering salah catat ukuran, warna, jumlah, deadline.
- ≡ƒñö Banyak chat hanya **konsultasi** tanpa kepastian beli ΓåÆ tetap menyita waktu admin.

**Nilai utama:** memangkas waktu administrasi (dari ┬▒1ΓÇô2 jam/hari ΓåÆ ┬▒10ΓÇô15 menit/hari), meminimalkan salah catat, dan memberi kesan layanan responsif 24/7.

---

## ≡ƒöä Solusi & Alur Sistem

Pelanggan menghubungi akun WhatsApp yang telah menjadi **asisten WhatsApp terintegrasi AI/LLM (NVIDIA Nemotron 3 via OpenRouter)**. Pelanggan bisa bertanya harga, jenis kain, tipe cat sablon, dan lainnya. Karena banyak pelanggan hanya konsultasi tanpa kepastian membeli, bot yang merespon ΓÇö bukan admin.

```
ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ   pesan masuk    ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ   routing    ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé  PELANGGAN   Γöé ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû║ Γöé  WAHA  Γöé ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû║  Γöé   N8N (orkestrasi)       Γöé
Γöé  (WhatsApp)  Γöé ΓùäΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ  Γöé        Γöé ΓùäΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ  Γöé                           Γöé
ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ   balasan bot    ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ              ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
                                                                   Γöé        Γöé
                                                        panggil LLMΓöé        Γöé baca/tulis data
                                                                   Γû╝        Γû╝
                                                     ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ   ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
                                                     Γöé OpenRouter   Γöé   Γöé  MongoDB  Γöé
                                                     Γöé (Nemotron 3) Γöé   ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
                                                     ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ         Γöé
                                                              ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓû╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
                                                              Γöé  WEB APP Next.js (Admin)     Γöé
                                                              Γöé  card order + ACC/REJECT/    Γöé
                                                              Γöé  SELESAI + konfirmasi bayar  Γöé
                                                              ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
```

### Alur detail:

1. **Konsultasi** ΓÇö Pelanggan tanya-tanya (harga, kain, cat) ΓåÆ bot menjawab **tanpa membuat pesanan**.
2. **Intake pesanan** ΓÇö Pelanggan berniat pesan ΓåÆ LLM mengekstraksi parameter pesanan dari chat bebas:
   - Jenis kaos/produk
   - Ukuran (S/M/L/XL) + jumlah per ukuran
   - Warna
   - Jumlah total / kuantitas
   - ≡ƒôà Deadline / tanggal jadi
   - ≡ƒôÄ (Opsional) keterangan desain & lampiran foto
3. **Dialog melengkapi parameter** ΓÇö Jika parameter wajib kurang, asisten **bertanya balik** secara spesifik atas parameter yang kurang. Konteks sesi dipertahankan sampai parameter lengkap (batal = sesi hangus).
4. **Ringkasan pesanan ΓåÆ Dashboard** ΓÇö Setelah lengkap, ringkasan disimpan ke MongoDB (status `new`, `is_seen: false`) dan muncul di web app sebagai **card order** berisi detail pesanan pelanggan, dengan tombol **ACC** / **REJECT**.
5. **ACC** ΓÇö Sistem otomatis membuat **Invoice PDF (Nota Order)** berisi QRIS lunas (simulasi), mengirim nota + **estimasi tanggal selesai** ke pelanggan via bot ΓåÆ tombol berubah menjadi **SELESAI**.
6. **REJECT** ΓÇö Bot otomatis mengirim alasan penolakan + tawaran revisi.
7. **Verifikasi pembayaran** ΓÇö Pelanggan bayar via QRIS (simulasi) lalu mengirim **bukti bayar** (foto/screenshot) via WA ΓåÆ bot menyimpan bukti + memberi notifikasi ke owner ΓåÆ owner mengonfirmasi di card order/preview nota:
   - **[Belum Masuk]** ΓåÆ bot kirim "pembayaran belum diterima, silakan cek kembali".
   - **[Sudah Masuk]** ΓåÆ pembayaran terkonfirmasi; bot kirim konfirmasi + "pesanan segera diproduksi" + estimasi selesai.
8. **SELESAI** ΓÇö Saat tombol diklik, asisten WA mengirim notifikasi ke pelanggan bahwa pesanannya sudah selesai (pembayaran lunas via QRIS).

> ≡ƒ¢ƒ **Keandalan:** sistem tetap berfungsi saat API LLM lambat ΓÇö panggilan dilengkapi retry/timeout, dan status pesanan persist di MongoDB (tidak boleh hilang).

---

## ≡ƒÅù∩╕Å Arsitektur & Tech Stack

### Prinsip penting

| # | Prinsip | Rincian |
|---|---------|---------|
| 1 | **Satu sumber kebenaran** | MongoDB menjadi sumber kebenaran tunggal untuk status pesanan; dashboard sinkron real-time (change stream/polling). |
| 2 | **Harga & kapasitas dikonfigurasi** | Harga per pcs & biaya sablon konfigurasi (default untuk demo); kapasitas produksi harian (X pcs/hari) di-set manual. |
| 3 | **Estimasi realistis** | Tanggal selesai dihitung dari kapasitas harian + antrean pesanan aktif + deadline pelanggan; jika deadline tidak masuk akal, bot menawarkan estimasi realistis. |
| 4 | **QRIS simulasi** | QRIS lunas per pesanan, nominal = total ΓÇö tanpa DP, tanpa gateway riil. |
| 5 | **Bahasa natural** | Bot memakai bahasa sehari-hari (Indonesia/Jawa); dashboard bisa dipahami admin tanpa pelatihan. |

### Tech Stack

| Lapisan | Teknologi | Peran |
|---------|-----------|-------|
| ≡ƒÆ¼ WhatsApp Gateway | [WAHA](https://waha.devlikeapro.com/) (`devlikeapro/waha`) | Terima/kirim pesan WhatsApp (termasuk media/gambar), sesi/auth |
| ≡ƒöÇ Orkestrasi | [n8n](https://n8n.io/) | Webhook WAHA, panggil LLM (OpenRouter), baca/tulis MongoDB, picu pengiriman pesan |
| ≡ƒñû LLM | **NVIDIA Nemotron 3** via [OpenRouter](https://openrouter.ai/) | Klasifikasi intent (konsultasi/pesanan), ekstraksi parameter, penyusunan balasan (JSON terstruktur) |
| ≡ƒÉì Backend | Python ┬╖ FastAPI | Logika domain: harga, estimasi, perakitan order, transisi status |
| ≡ƒìâ Database | MongoDB (`mongo:7`) | Sumber kebenaran: pesanan, status, pembayaran, media |
| ≡ƒûÑ∩╕Å Frontend | Next.js | Dashboard admin: card KPI, sidebar (Orderan dengan filter status ΓÇö pesanan masuk = tab Baru/Pending unread), card order ACC/REJECT/SELESAI, konfirmasi pembayaran |
| ≡ƒÉ│ Deployment | Docker Compose | Semua komponen berjalan sebagai service terpisah dalam satu mesin demo |

---

## ≡ƒöâ Status Pesanan & Pembayaran

### Status pesanan

```
 new/pending ΓöÇΓöÇΓû║ accepted ΓöÇΓöÇΓû║ done
 (unread)   Γöé      (ACC)       (SELESAI)
            ΓööΓöÇΓöÇΓû║ rejected      Γû▓
              (REJECT)         Γöé
                   verifikasi pembayaran confirmed
                   (bukti bayar ΓåÆ owner konfirmasi)
```

| Status | Arti | Trigger | Aksi otomatis |
|--------|------|---------|---------------|
| `new` / `pending` | Menunggu persetujuan | Ringkasan lengkap dibuat (`is_seen: false`) | Muncul di menu "Orderan" tab Baru/Pending dengan penanda unread + kirim ringkasan ke pelanggan |
| `accepted` | Disetujui admin | Admin klik **ACC** | Generate nota PDF + QRIS lunas ΓåÆ kirim ke pelanggan + estimasi selesai |
| `rejected` | Ditolak admin | Admin klik **REJECT** | Kirim alasan + tawaran revisi |
| `done` | Produksi selesai | Admin klik **SELESAI** | Kirim notifikasi selesai ke pelanggan |

> Alur **unread**: order baru muncul di "Orderan" tab Baru dengan titik maroon (unread); setelah owner membukanya, `is_seen = true` (`new` ΓåÆ `pending`) dan pesanan lanjut di tab Pending.

### Status pembayaran

| Kondisi | Aksi |
|---------|------|
| Pelanggan kirim bukti bayar (foto/screenshot) | Disimpan sebagai lampiran (`payments.proof_media_ref`) + notifikasi ke owner |
| Owner pilih **[Belum Masuk]** | Bot: "pembayaran belum diterima, silakan cek kembali" |
| Owner pilih **[Sudah Masuk]** | `payments.status = "confirmed"` + isi `paid_at` ΓåÆ bot: pembayaran terkonfirmasi + pesanan segera diproduksi + estimasi selesai |

---

## Γ£¿ Fitur Utama

| ID | Fitur | Prioritas | Keterangan |
|----|-------|-----------|------------|
| F1 | Koneksi WhatsApp (WAHA) | P0 | Terima/kirim pesan & media, sesi/auth |
| F2 | Routing & orkestrasi (N8N) | P0 | Menghubungkan WA Γåö LLM Γåö DB |
| F3 | Klasifikasi intent (konsultasi/pesanan) | P0 | Fondasi perilaku bot |
| F4 | Parsing & ekstraksi parameter | P0 | Output JSON terstruktur |
| F5 | Dialog melengkapi parameter | P0 | Bertanya jika kurang |
| F6 | Hitung harga otomatis | P0 | `total = ╬ú (jumlah ├ù harga/pcs) + biaya sablon` |
| F7 | Estimasi tanggal selesai | P0 | Kapasitas harian + antrean + deadline |
| F8 | Dashboard admin (Next.js) | P0 | KPI + sidebar Orderan (filter status; pesanan masuk = tab Baru/Pending) + card order ACC/REJECT/SELESAI |
| F9 | Notifikasi status ke pelanggan | P0 | Otomatis via WA |
| F10 | QRIS lunas per pesanan (simulasi) | P1 | Generate per order (nominal = total), tanpa gateway riil |
| F11 | Foto desain (multimodal) | P1 | Melampirkan gambar ke pesanan |
| F12 | Perhitungan kapasitas harian | P1 | Untuk estimasi selesai |
| F13 | Invoice PDF (Nota Order) + QRIS otomatis | P0 | Generate saat ACC (nota berisi QRIS lunas) + kirim ke pelanggan |
| F14 | Verifikasi pembayaran (bukti bayar) | P0 | Bukti ΓåÆ owner konfirmasi ΓåÆ bot kirim pesan sesuai keputusan |

### Struktur UI Dashboard (Next.js)

- **Halaman utama (Dashboard):** card-card ringkasan KPI ΓÇö jumlah pesanan baru, pending, accepted, done, total pendapatan.
- **Sidebar menu:**
  - **Orderan** ΓåÆ satu menu untuk semua pesanan dengan **tab filter status** (Semua/Baru/Pending/Disetujui/Ditolak/Selesai).
  - Pesanan yang **belum dilihat owner** (`is_seen: false`) ditandai **titik maroon + badge BARU** pada tab Baru/Pending.
  - **Produk, Pelanggan** ΓåÆ katalog & data pelanggan.
- **Card order:** detail pesanan (produk, ukuran, warna, jumlah, total, deadline) + tombol **ACC**/**REJECT** ΓåÆ setelah ACC berubah jadi **SELESAI** + konfirmasi pembayaran **[Sudah Masuk]/[Belum Masuk]**.

### Kebutuhan non-fungsional (target)

| Aspek | Target |
|-------|--------|
| Respons bot | < 4 detik (di luar antrean) |
| Muat daftar order | < 2 detik |
| LLM lambat | Tetap berfungsi (retry/timeout) |
| Antarmuka | Mobile-friendly, bahasa Indonesia/Jawa |
| Keamanan | API key via env var; hanya admin yang bisa ubah status |

---

## ≡ƒÉ│ Menjalankan dengan Docker

Stack lengkap (database & lainnya) berjalan via **Docker Compose** dengan **4 kontainer**:

| # | Service | Image | Port host | Peran |
|---|---------|-------|-----------|-------|
| 1 | `mongodb` | `mongo:7` | `27017` | Database |
| 2 | `waha` | `devlikeapro/waha:latest` | `3001` ΓåÆ 3000 | WhatsApp HTTP API |
| 3 | `n8n` | `n8nio/n8n:latest` | `5678` | Orchestrator workflow |
| 4 | `backend` | build dari `./backend` | `8000` | FastAPI (logika domain) |

> Γä╣∩╕Å Frontend Next.js **tidak termasuk** 4 kontainer ini ΓÇö jalankan terpisah (lokal/Vercel):
>
> ```bash
> cd frontend
> npm install
> npm run dev          # ΓåÆ http://localhost:3000/admin
> ```
>
> Frontend mengarah ke API backend di `http://localhost:8000` (belum tersambung ΓÇö saat ini memakai data contoh dari spek desain).
> ≡ƒôä Nota PDF & gambar QRIS tersimpan persist di volume Docker `invoice_data` (`/app/data/invoices`).

### Prasyarat

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (Windows/Mac) atau Docker Engine + Compose (Linux)
- Python 3.10+ (untuk menjalankan seeder di host)

### Langkah menjalankan

```bash
# 1. Salin .env.example menjadi .env lalu isi nilainya
cp .env.example .env        # Linux/Mac
copy .env.example .env      # Windows

# 2. Build & jalankan semua service (detached)
docker compose up -d --build

# 3. Cek status (semua harus "healthy")
docker compose ps

# 4. Lihat log gabungan
docker compose logs -f
```

### Akses antarmuka

| Service | URL |
|---------|-----|
| Dashboard WAHA (login) | http://localhost:3001 |
| UI n8n | http://localhost:5678 |
| API backend (Swagger UI) | http://localhost:8000/docs |
| Health check backend | http://localhost:8000/health |
| MongoDB | `localhost:27017` |

### Reset data Docker (opsional)

```powershell
# Windows PowerShell ΓÇö menghapus volume data (mongo, sessions, n8n)
./scripts/reset-docker-data.ps1
```

### Catatan Docker (troubleshooting yang sudah ditempuh)

1. Image WAHA yang benar: `devlikeapro/waha` (bukan `devlikea/waha`).
2. WAHA di-mapping ke **port 3001** host (port 3000 bentrok dengan project lain).
3. `WAHA_RUN_XVFB=false` ΓÇö `xvfb-run` gagal di beberapa environment; langsung jalankan `node dist/main`.
4. Healthcheck WAHA memakai **node TCP connect** (bukan `curl`/`wget`, yang rusak di image).

---

## ΓÜÖ∩╕Å Konfigurasi Environment

Semua variabel ada di `.env` (salin dari `.env.example`):

| Variabel | Keterangan |
|----------|------------|
| `TZ` | Zona waktu (default `Asia/Jakarta`) |
| `MONGO_INITDB_ROOT_USERNAME` / `MONGO_INITDB_ROOT_PASSWORD` | Kredensial root MongoDB |
| `MONGO_DB` | Nama database (default `umkm_sablon`) |
| `WAHA_DASHBOARD_USERNAME` / `WAHA_DASHBOARD_PASSWORD` | Login dashboard WAHA |
| `WAHA_API_KEY` | API key akses REST WAHA dari n8n/backend |
| `OPENROUTER_API_KEY` | API key LLM dari https://openrouter.ai/keys |
| `LLM_MODEL` | Model LLM (default `nvidia/nemotron-3-ultra`) |
| `DAILY_CAPACITY_PCS` | Kapasitas produksi harian (pcs/hari) untuk estimasi selesai (FR-07) |
| `OWNER_WA` | Nomor WA owner (format `628xxx`) ΓÇö notifikasi bukti bayar baru (FR-14.2) |
| `WAHA_SESSION` | Nama sesi WAHA untuk kirim notifikasi (default `default`) |
| `SHOP_NAME` / `SHOP_PHONE` | Identitas toko pada nota order (FR-13) |

> ΓÜá∩╕Å Jangan commit `.env` ke repository. Ganti semua password default sebelum deploy, dan regenerate API key yang pernah tampil di percakapan.

---

## ≡ƒî▒ Seeder Data (Katalog & Harga)

Setelah MongoDB hidup, isi katalog dummy (6 produk + 7 aturan harga):

```bash
python seed/seed.py \
  --uri "mongodb://<USER>:<PASS>@localhost:27017/umkm_sablon?authSource=admin" \
  --db umkm_sablon
```

- **Produk** (contoh): Kaos Cotton Combed 24s/30s/40s, Polo Pique, Hoodie Fleece, Tote Bag Canvas.
- **Aturan harga**: biaya sablon per warna cetak, setup fee, diskon jumlah, express fee, flat addon.
- ΓÜá∩╕Å Seeder melakukan `drop` pada collection `products` & `pricing_rules` ΓÇö jalankan sebelum demo.

Harga per pcs & biaya sablon dikonfigurasi di database (default untuk demo) ΓÇö lihat [`docs/PANDUAN-GANTI-PRICELIST.md`](docs/PANDUAN-GANTI-PRICELIST.md) untuk mengganti pricelist tanpa mengubah kode.

---

## ΓÜí Setup n8n & WAHA

Workflow penghubung WAHA ΓåÆ LLM/Backend ΓåÆ WAHA sudah tersedia di [`n8n/workflow-waha-backend.json`](n8n/workflow-waha-backend.json):

```
WAHA (incoming message)
   ΓåÆ Webhook n8n: /webhook/waha
   ΓåÆ HTTP: POST backend:8000/api/messages  {text, wa_phone}
   ΓåÆ HTTP: POST waha:3000/api/sendText     {session, chatId, text}
```

Langkah setup:

1. Buka UI n8n ΓåÆ **Workflows** ΓåÆ **Import from File** ΓåÆ pilih `n8n/workflow-waha-backend.json`.
2. Salin URL Webhook (`http://localhost:5678/webhook/waha`).
3. Di dashboard WAHA (`http://localhost:3001`) ΓåÆ **Settings/Webhooks** ΓåÆ set event `message.upsert` ke URL webhook tersebut.
4. **Pairing WhatsApp**: scan QR code di dashboard WAHA dengan nomor WhatsApp uji.
5. Aktifkan workflow (toggle **Active**).

> Di dalam network Docker, `backend` dan `waha` adalah nama host antar-container (`http://backend:8000`, `http://waha:3000`).

---

## ≡ƒöî REST API Backend

Dokumentasi interaktif: **http://localhost:8000/docs** (Swagger UI).

| Method | Endpoint | Fungsi |
|--------|----------|--------|
| GET | `/health` | Status service + koneksi MongoDB |
| GET | `/api/products` | List produk katalog |
| POST/PUT/DELETE | `/api/products[/sku]` | CRUD produk |
| GET/POST/DELETE | `/api/pricing-rules[/id]` | CRUD aturan harga |
| POST | `/api/quote` | Hitung harga |
| POST | `/api/messages` | Proses pesan ΓåÆ intent + balasan + state (LLM + sesi per `wa_phone`) |
| POST | `/api/messages/{wa_phone}/design` | Terima file desain (dari WAHA/n8n) ΓåÆ lampirkan ke pesanan |
| GET/DELETE | `/api/sessions/{wa_phone}` | Lihat/reset sesi percakapan |
| POST | `/api/orders` | Buat order baru (status `new`, `is_seen: false`) |
| GET | `/api/orders` | List order ΓÇö filter `?status=` dan `?unread=true` (tab Baru/Pending di Orderan) |
| GET | `/api/orders/{order_no}` | Detail order |
| PATCH | `/api/orders/{order_no}/seen` | Owner membuka order ΓåÆ `is_seen=true` (`new` ΓåÆ `pending`) |
| PATCH | `/api/orders/{order_no}/status` | Transisi status (ACC/REJECT/SELESAI) + pipeline otomatis (invoice PDF + QRIS + notifikasi WA) |
| POST | `/api/orders/{order_no}/design` | Lampirkan file desain ke order (opsional) |
| PATCH | `/api/orders/{order_no}/design/{index}` | Validasi desain admin (approved/rejected + note) |
| POST | `/api/orders/{order_no}/payment/proof` | Terima bukti bayar pelanggan ΓåÆ simpan + notif owner (FR-14.1ΓÇô14.2) |
| PATCH | `/api/orders/{order_no}/payment` | Konfirmasi owner: `sudah_masuk` / `belum_masuk` ΓåÆ bot kirim pesan sesuai (FR-14.3ΓÇô14.5) |
| GET | `/api/orders/{order_no}/invoice` | Unduh Invoice PDF (Nota Order, FR-13.6) |
| GET | `/api/orders/{order_no}/qris` | Unduh gambar QRIS simulasi (FR-13.3) |

Contoh cepat:

```bash
# Uji kesehatan
curl http://localhost:8000/health

# Kirim pesan seolah-olah dari pelanggan
curl -X POST http://localhost:8000/api/messages \
  -H "Content-Type: application/json" \
  -d '{"text": "kaos combed 30s sablon rubber 2 warna 50 pcs deadline 20 Desember", "wa_phone": "628123456789"}'
```

---

## ≡ƒôü Struktur Project

```
AI-innovation/
Γö£ΓöÇΓöÇ backend/                  # Backend Python (FastAPI)
Γöé   Γö£ΓöÇΓöÇ app/
Γöé   Γöé   Γö£ΓöÇΓöÇ main.py           # Entry point FastAPI + /health
Γöé   Γöé   Γö£ΓöÇΓöÇ config.py         # Settings (env): kapasitas harian, owner WA, identitas toko
Γöé   Γöé   Γö£ΓöÇΓöÇ db.py             # Koneksi & index MongoDB
Γöé   Γöé   Γö£ΓöÇΓöÇ llm.py            # LLM Gateway (OpenRouter)
Γöé   Γöé   Γö£ΓöÇΓöÇ dialog.py         # State percakapan per nomor WA
Γöé   Γöé   Γö£ΓöÇΓöÇ pricing.py        # Kalkulasi harga
Γöé   Γöé   Γö£ΓöÇΓöÇ estimation.py     # Estimasi selesai (kapasitas harian + antrean, FR-07)
Γöé   Γöé   Γö£ΓöÇΓöÇ invoice.py        # Invoice PDF (Nota Order) + QRIS simulasi (FR-13)
Γöé   Γöé   Γö£ΓöÇΓöÇ notify.py         # Notifikasi WhatsApp via WAHA (best-effort, FR-10/14)
Γöé   Γöé   Γö£ΓöÇΓöÇ orders.py         # Perakitan & transisi order
Γöé   Γöé   Γö£ΓöÇΓöÇ models.py         # Pydantic models (Product, Order, Payment, Session, ...)
Γöé   Γöé   ΓööΓöÇΓöÇ routes.py         # REST API
Γöé   Γö£ΓöÇΓöÇ Dockerfile
Γöé   ΓööΓöÇΓöÇ requirements.txt
Γö£ΓöÇΓöÇ n8n/
Γöé   Γö£ΓöÇΓöÇ workflow-waha-backend.json   # Workflow siap impor
Γöé   ΓööΓöÇΓöÇ README-WORKFLOW.md
Γö£ΓöÇΓöÇ frontend/                  # Web Admin Next.js (App Router + Tailwind v4)
Γöé   Γö£ΓöÇΓöÇ app/admin/             # Dashboard, Orderan (incl. pesanan masuk/unread), Produk, Pelanggan
Γöé   Γö£ΓöÇΓöÇ components/            # Sidebar, TopbarPill, OrderCard, Modal, badge, dsb.
Γöé   ΓööΓöÇΓöÇ lib/                   # Design tokens, formatter, data contoh (mock)
Γö£ΓöÇΓöÇ seed/
Γöé   Γö£ΓöÇΓöÇ seed_products.json    # Katalog dummy (6 produk)
Γöé   Γö£ΓöÇΓöÇ seed_rules.json       # Aturan harga (7 aturan)
Γöé   ΓööΓöÇΓöÇ seed.py               # Seeder
Γö£ΓöÇΓöÇ scripts/
Γöé   ΓööΓöÇΓöÇ reset-docker-data.ps1 # Reset volume Docker (Windows)
Γö£ΓöÇΓöÇ docs/
Γöé   Γö£ΓöÇΓöÇ PANDUAN-DOCKER.md            # Panduan lengkap Docker
Γöé   Γö£ΓöÇΓöÇ PANDUAN-GANTI-PRICELIST.md   # Cara ganti pricelist via DB
Γöé   ΓööΓöÇΓöÇ 2026-12-*.md                 # Catatan harian
Γö£ΓöÇΓöÇ docker-compose.yml        # 4 kontainer: backend, n8n, mongodb, waha
Γö£ΓöÇΓöÇ .env.example              # Template environment
Γö£ΓöÇΓöÇ PRD.md                    # Product Requirements Document
Γö£ΓöÇΓöÇ SRS.md                    # Software Requirements Specification
Γö£ΓöÇΓöÇ PROJECT-BRIEF.md          # Brief master project
Γö£ΓöÇΓöÇ SECURITY-BRIEF.md         # Catatan keamanan
ΓööΓöÇΓöÇ TODO.md                   # Checklist kerja
```

---

## ≡ƒÆ│ Pembayaran QRIS

**Scope demo (simulasi):** QRIS **lunas per pesanan** ΓÇö nominal = total harga, **tanpa DP**, tanpa gateway riil.

Alur pembayaran:

1. Admin klik **ACC** ΓåÆ sistem otomatis membuat **Invoice PDF (Nota Order)** ΓÇö memuat nomor nota, order ID, data pelanggan, daftar item (produk, warna, ukuran, jumlah, harga), total, deadline, estimasi selesai, identitas toko ΓÇö plus **QRIS pembayaran** (simulasi) terkait order ID, disimpan juga sebagai aset gambar terpisah (untuk kirim ulang).
2. Nota PDF (berisi QRIS lunas) dikirim otomatis ke pelanggan via bot WhatsApp.
3. Pelanggan bayar lalu mengirim **bukti pembayaran** (foto/screenshot) via WA ΓåÆ disimpan (`payments.proof_media_ref`) + notifikasi ke owner.
4. Owner mengonfirmasi di card order / preview nota: **[Sudah Masuk]** / **[Belum Masuk]** ΓåÆ bot mengirim pesan yang sesuai ke pelanggan (lihat [Status Pesanan & Pembayaran](#-status-pesanan--pembayaran)).
5. Saat admin klik **SELESAI**, bot mengirim notifikasi selesai (pembayaran sudah lunas via QRIS).

> ≡ƒö£ Integrasi QRIS dinamis riil (Xendit/Midtrans) + verifikasi pembayaran otomatis = **roadmap**, di luar scope demo.

---

## ≡ƒôÜ Dokumentasi Terkait

| Dokumen | Isi |
|---------|-----|
| [PRD.md](PRD.md) | Product Requirements Document ΓÇö tujuan, user flow, fitur & prioritas, metrik dampak |
| [SRS.md](SRS.md) | Software Requirements Specification ΓÇö kebutuhan fungsional & non-fungsional, status pesanan, rencana pengujian |
| [PROJECT-BRIEF.md](PROJECT-BRIEF.md) | Brief master: arsitektur, status progres, kredensial, hasil uji |
| [SECURITY-BRIEF.md](SECURITY-BRIEF.md) | Catatan keamanan |
| [TODO.md](TODO.md) | Checklist kerja tim |
| [docs/PANDUAN-DOCKER.md](docs/PANDUAN-DOCKER.md) | Panduan lengkap menjalankan stack Docker |
| [docs/PANDUAN-GANTI-PRICELIST.md](docs/PANDUAN-GANTI-PRICELIST.md) | Cara mengganti katalog & aturan harga tanpa ubah kode |
| [n8n/README-WORKFLOW.md](n8n/README-WORKFLOW.md) | Setup workflow n8n |

---

## ≡ƒù║∩╕Å Roadmap

- [ ] Integrasi QRIS dinamis riil (Xendit/Midtrans/QRIS) + verifikasi pembayaran otomatis
- [ ] Autentikasi multi-user & role
- [ ] Multi-channel (Instagram, Facebook, marketplace)
- [ ] Analitik & prediksi permintaan
- [ ] Logistik/pengiriman

---

## ≡ƒæÑ Tim & Pembagian Peran

| Orang | Peran | Deliverable |
|-------|-------|-------------|
| A | Backend AI (Python) | Parser LLM (prompt + JSON), hitung harga & estimasi, logika state |
| B | Orkestrasi & WA (N8N + WAHA) | Hubungkan alur, kirim/terima pesan, trigger notifikasi |
| C | Frontend (Next.js) + data | Dashboard card order, ACC/REJECT/SELESAI, koneksi MongoDB |

---

<div align="center">

**UMKM-ASIST** ΓÇö dibangun untuk Jogja AI Innovation Sprint 2026 ≡ƒÜÇ

</div>
