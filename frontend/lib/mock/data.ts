import type { Customer, Order, Product, RecentOrder } from "../types";

/* ============================================================
   DATA CONTOH — persis dari spek desain (DESAIN-*-SPEC.md)
   ============================================================ */

export const ORDERS: Order[] = [
  {
    id: "ORD-0012",
    status: "pending",
    isSeen: true,
    enteredAt: "2026-04-10",
    customerName: "Rizky Pratama",
    customerPhone: "0812-3456-7890",
    items: [
      { product: "Kaos Cotton Combed 30s", color: "Krem", size: "L", qty: 24, hasDesign: true },
      { product: "Kaos Cotton Combed 30s", color: "Krem", size: "XL", qty: 12, hasDesign: true },
    ],
    subtotal: 3_120_000,
    deadline: "2026-04-25",
    estimate: null, // estimasi dihitung saat ACC (FR-07)
  },
  {
    id: "ORD-0011",
    status: "new",
    isSeen: false,
    enteredAt: "2026-04-11",
    customerName: "Dewi Lestari",
    customerPhone: "0857-1122-3344",
    items: [
      { product: "Hoodie Fleece", color: "Hijau Army", size: "M", qty: 40, hasDesign: true },
    ],
    subtotal: 6_600_000,
    deadline: "2026-05-02",
    estimate: null, // estimasi dihitung saat ACC (FR-07)
  },
  {
    id: "ORD-0010",
    status: "accepted",
    isSeen: true,
    enteredAt: "2026-04-06",
    customerName: "Klub Futsal Garuda",
    customerPhone: "0821-9988-7766",
    items: [
      { product: "Kaos Dry-Fit", color: "Hitam", size: "M", qty: 10, hasDesign: true },
      { product: "Kaos Dry-Fit", color: "Hitam", size: "L", qty: 8, hasDesign: true },
    ],
    subtotal: 1_710_000,
    deadline: "2026-04-20",
    estimate: "2026-04-18",
    paymentStatus: "unconfirmed",
  },
  {
    id: "ORD-0009",
    status: "done",
    isSeen: true,
    enteredAt: "2026-03-30",
    customerName: "Sanggar Wayang Budaya",
    customerPhone: "0813-5566-7788",
    items: [
      { product: "Kaos Cotton Combed 24s", color: "Putih", size: "All Size", qty: 50, hasDesign: true },
    ],
    subtotal: 3_900_000,
    deadline: "2026-04-12",
    estimate: "2026-04-10",
  },
  {
    id: "ORD-0008",
    status: "rejected",
    isSeen: true,
    enteredAt: "2026-04-05",
    customerName: "Andi Saputra",
    customerPhone: "0878-2233-4455",
    items: [
      { product: "Totebag Kanvas", color: "Natural", size: "35x40", qty: 5, hasDesign: false },
    ],
    subtotal: 225_000,
    deadline: "2026-04-14",
    estimate: null,
    rejectReason: "Jumlah di bawah minimum order (12 pcs).",
  },
  {
    id: "ORD-0007",
    status: "pending",
    isSeen: true,
    enteredAt: "2026-04-09",
    customerName: "Kedai Kopi Senja",
    customerPhone: "0812-7788-9900",
    items: [
      { product: "Apron Kanvas", color: "Cokelat", size: "Standar", qty: 15, hasDesign: false },
    ],
    subtotal: 1_050_000,
    deadline: "2026-04-28",
    estimate: null, // estimasi dihitung saat ACC (FR-07)
  },
];

export const PRODUCTS: Product[] = [
  {
    id: "PRD-001",
    name: "Hoodie Fleece",
    category: "Hoodie",
    description: "Hoodie fleece hangat dengan pilihan ukuran lengkap.",
    colors: ["Abu-abu", "Hitam", "Maroon"],
    sizes: ["S", "M", "L", "XL", "XXL"],
    pricePerUnit: 135_000,
    printCostPerUnit: 30_000,
    dailyCapacity: 45,
    active: true,
  },
  {
    id: "PRD-002",
    name: "Kaos Polos",
    category: "Kaos",
    description: "Kaos cotton combed untuk kebutuhan sablon harian.",
    colors: ["Hitam", "Putih", "Maroon", "Navy"],
    sizes: ["S", "M", "L", "XL"],
    pricePerUnit: 70_000,
    printCostPerUnit: 20_000,
    dailyCapacity: 120,
    active: true,
  },
  {
    id: "PRD-003",
    name: "Totebag Kanvas",
    category: "Aksesori",
    description: "Totebag kanvas natural untuk merchandise dan acara komunitas.",
    colors: ["Natural", "Hitam"],
    sizes: ["35 x 40 cm"],
    pricePerUnit: 30_000,
    printCostPerUnit: 15_000,
    dailyCapacity: 80,
    active: true,
  },
];

/**
 * Pelanggan DITURUNKAN dari ORDERS (sumber tunggal) — mencerminkan alur asli:
 * bot upsert profil pelanggan per nomor WA setiap ada pesanan (lihat MONGODB-SCHEMA §2),
 * lalu menu Pelanggan menampilkan agregatnya.
 *
 * - orderCount = semua pesanan (termasuk yang ditolak — tetap interaksi)
 * - totalSpent = hanya pesanan non-rejected
 * - status     = "active" jika sudah pernah transaksi sukses (accepted/done), selain itu "new"
 */
export const CUSTOMERS: Customer[] = (() => {
  const byPhone = new Map<
    string,
    { name: string; phone: string; count: number; spent: number; last: string; hasSuccess: boolean }
  >();
  for (const o of [...ORDERS].sort((a, b) => b.enteredAt.localeCompare(a.enteredAt))) {
    const c = byPhone.get(o.customerPhone);
    if (c) {
      c.count += 1;
      if (o.status !== "rejected") c.spent += o.subtotal;
      if (o.status === "accepted" || o.status === "done") c.hasSuccess = true;
      if (o.enteredAt > c.last) {
        c.last = o.enteredAt;
        c.name = o.customerName;
      }
    } else {
      byPhone.set(o.customerPhone, {
        name: o.customerName,
        phone: o.customerPhone,
        count: 1,
        spent: o.status === "rejected" ? 0 : o.subtotal,
        last: o.enteredAt,
        hasSuccess: o.status === "accepted" || o.status === "done",
      });
    }
  }
  return [...byPhone.values()]
    .sort((a, b) => b.last.localeCompare(a.last))
    .map((c, i) => ({
      id: `CUS-${String(i + 1).padStart(2, "0")}`,
      name: c.name,
      phone: c.phone,
      orderCount: c.count,
      totalSpent: c.spent,
      lastOrderAt: c.last,
      status: (c.hasSuccess ? "active" : "new") as Customer["status"],
    }));
})();

/* ---------- Dashboard ---------- */

/**
 * KPI dashboard DITURUNKAN dari ORDERS (sumber tunggal) — konsisten dengan alur asli,
 * di mana angka-angka ini adalah agregasi dari koleksi `orders` di database.
 *
 * - baru       = pesanan belum dibuka owner (status `new`)
 * - pending    = sudah dibuka tapi belum diputuskan
 * - selesai    = pesanan berstatus `done`
 * - pendapatan = Σ subtotal pesanan yang sudah di-ACC (accepted + done)
 */
export const DASHBOARD_KPI = {
  baru: ORDERS.filter((o) => o.status === "new").length,
  pending: ORDERS.filter((o) => o.status === "pending").length,
  selesai: ORDERS.filter((o) => o.status === "done").length,
  pendapatan: ORDERS.filter((o) => o.status === "accepted" || o.status === "done").reduce(
    (sum, o) => sum + o.subtotal,
    0,
  ),
};

/** 5 pesanan terbaru (urut tanggal masuk, terbaru dulu) — turunan ORDERS */
export const RECENT_ORDERS: RecentOrder[] = [...ORDERS]
  .sort((a, b) => b.enteredAt.localeCompare(a.enteredAt))
  .slice(0, 5)
  .map((o) => ({
    id: o.id,
    customer: o.customerName,
    customerType: o.items[0]?.product ?? "-",
    date: o.enteredAt,
    status: o.status,
    total: o.subtotal,
  }));


