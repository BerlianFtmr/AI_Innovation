"""Pydantic models untuk domain UMKM Sablon/Konveksi."""

from datetime import datetime
from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


# ---------------------------------------------------------------
# Katalog & Aturan Harga (Config-Driven — mudah diganti)
# ---------------------------------------------------------------
class Product(BaseModel):
    """Produk di katalog. Harga dasar per piece (IDR)."""

    model_config = ConfigDict(extra="ignore")

    sku: str
    name: str
    category: str = "garment"
    size_type: List[str] = Field(default_factory=lambda: ["S", "M", "L", "XL"])
    base_price_per_piece: int
    description: str = ""
    active: bool = True
    # Field katalog untuk dashboard admin (tidak dipakai pricing engine):
    colors: List[str] = Field(default_factory=list)
    print_cost_per_piece: int = 0
    daily_capacity: int = 0
    image: str = ""


class PricingRule(BaseModel):
    """Aturan harga. `rule_type` menentukan cara perhitungannya."""

    model_config = ConfigDict(extra="ignore")

    name: str
    # Filter produk yang dikenai aturan, mis. {"category": "garment"}
    applies_to: Dict = Field(default_factory=dict)
    # Filter jenis cetak (rubber/dtg/bordir). None = berlaku untuk semua jenis.
    print_type: Optional[str] = None
    rule_type: Literal[
        "print_surcharge",
        "setup_fee",
        "flat_addon",
        "qty_discount",
        "express_fee",
    ]
    add_per_color: Optional[int] = None      # print_surcharge
    per_color_one_time: Optional[int] = None # setup_fee
    flat_addon: Optional[int] = None         # flat_addon
    bracket: Optional[List[Dict]] = None     # qty_discount: [{minQty, discountPct}]
    trigger: Optional[Dict] = None           # express_fee: {leadDaysLt}
    percent_fee: Optional[int] = None        # express_fee
    active: bool = True


# ---------------------------------------------------------------
# Quote (Kalkulasi Harga)
# ---------------------------------------------------------------
class QuoteLineIn(BaseModel):
    product_id: str
    size_breakdown: Dict[str, int] = Field(default_factory=dict)
    color_count: int = 1
    print_type: str = "rubber"  # rubber | dtg | bordir | ...


class QuoteRequest(BaseModel):
    lines: List[QuoteLineIn]
    lead_days: Optional[int] = None  # deadline dalam hari (untuk express fee)


class QuoteLineOut(BaseModel):
    product_id: str
    product_name: str
    qty: int
    color_count: int
    print_type: str
    unit_price: int
    line_total: int
    discount_pct: int


class QuoteOut(BaseModel):
    lines: List[QuoteLineOut]
    subtotal: int
    setup_fee: int
    express_fee: int
    total: int
    currency: str = "IDR"


# ---------------------------------------------------------------
# Order
# ---------------------------------------------------------------
OrderStatus = Literal[
    "new",       # order baru — belum dilihat owner (unread)
    "pending",   # sudah dilihat owner — menunggu keputusan
    "accepted",  # ACC — link nota publik (/pay/{token}) dikirim ke pelanggan
    "rejected",  # ditolak admin (+ alasan)
    "done",      # produksi selesai
]

PaymentStatus = Literal["pending", "paid"]


class PaymentRecord(BaseModel):
    """Pembayaran per pesanan (FR-11/FR-14 — gateway simulasi bergaya webhook).

    Nota = halaman web publik `/pay/{token}` (token UUID, dibuat saat ACC).
    `status` lama `"confirmed"` (dokumen Mongo lama) dinormalisasi menjadi
    `"paid"` saat dibaca — lihat `normalize_payment_status` di routes.py.
    """

    model_config = ConfigDict(extra="ignore")

    token: str = ""              # UUID — kunci URL nota + callback bayar (dibuat saat ACC)
    status: PaymentStatus = "pending"
    paid_at: Optional[datetime] = None
    paid_via: Optional[str] = None  # "link" (gateway simulasi) | "manual" (override owner)
    proof_media_ref: str = ""    # bukti bayar terakhir dari pelanggan (jalur cadangan)


class OrderItem(BaseModel):
    product_id: str
    product_name: str
    size_breakdown: Dict[str, int] = Field(default_factory=dict)
    print_type: str = "rubber"
    color_count: int = 1
    unit_price: int
    line_total: int


class DesignFile(BaseModel):
    filename: str
    mime: str
    size_bytes: int
    url: str = ""
    status: str = "pending"  # pending | approved | rejected
    note: str = ""


class TimelineEvent(BaseModel):
    status: str
    at: datetime
    by: str = "system"


class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")

    order_no: str
    customer_wa: str
    customer_name: str = ""
    status: OrderStatus = "new"
    is_seen: bool = False
    items: List[OrderItem] = Field(default_factory=list)
    total_amount: int
    currency: str = "IDR"
    design_files: List[DesignFile] = Field(default_factory=list)  # media[] (opsional)
    design_notes: str = ""
    # True = order dibuat bot tanpa file desain karena pelanggan EKSPLISIT minta
    # menyusul ("desainnya menyusul") — produksi menunggu file (blueprint §0.2).
    # Jalur manual POST /api/orders selalu False (bebas tanpa desain).
    design_deferred: bool = False
    reject_reason: Optional[str] = None       # alasan REJECT (FR-10.3, tampil di dashboard)
    target_deadline: Optional[str] = None
    estimated_finish: Optional[str] = None    # estimasi selesai (FR-07)
    deadline_feasible: Optional[bool] = None  # False = deadline di bawah estimasi (FR-07.2)
    payments: PaymentRecord = Field(default_factory=PaymentRecord)
    timeline: List[TimelineEvent] = Field(default_factory=list)
    source_chat: str = "wa"
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


# ---------------------------------------------------------------
# Sesi Dialog (state percakapan per nomor WhatsApp)
# ---------------------------------------------------------------
DialogState = Literal["idle", "drafting", "order_created"]


class SessionParams(BaseModel):
    """Parameter pesanan yang terkumpul sejauh ini dari percakapan."""

    customer_name: Optional[str] = None  # pesanan atas nama siapa (untuk nota)
    product_sku: Optional[str] = None
    product_name: Optional[str] = None
    sizes: Dict[str, int] = Field(default_factory=dict)
    color_count: Optional[int] = None
    print_type: Optional[str] = None
    deadline: Optional[str] = None  # YYYY-MM-DD
    design_notes: Optional[str] = None  # keterangan desain (opsional, FR-04.1)
    # True = pelanggan eksplisit minta kirim desain menyusul (sticky; hanya file
    # yang benar-benar masuk yang meng-clear — lihat dialog.attach_design).
    design_deferred: bool = False


class ChatSession(BaseModel):
    """Satu sesi = satu nomor WhatsApp. Di Mongo koleksi `chat_sessions`."""

    wa_phone: str
    state: DialogState = "idle"
    params: SessionParams = Field(default_factory=SessionParams)
    design_files: List[DesignFile] = Field(default_factory=list)
    last_order_no: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
