import type { Customer, IncomingOrder, Order, Product, RecentOrder } from "../types";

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
    estimate: "2026-04-22",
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
    estimate: "2026-04-29",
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
    estimate: "2026-04-25",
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

export const CUSTOMERS: Customer[] = [
  { id: "CUS-01", name: "Putri Ayu", phone: "0896-1234-5678", orderCount: 1, totalSpent: 660_000, lastOrderAt: "2026-04-12", status: "active" },
  { id: "CUS-02", name: "Dewi Lestari", phone: "0857-1122-3344", orderCount: 1, totalSpent: 6_600_000, lastOrderAt: "2026-04-11", status: "active" },
  { id: "CUS-03", name: "Rizky Pratama", phone: "0812-3456-7890", orderCount: 1, totalSpent: 3_120_000, lastOrderAt: "2026-04-10", status: "active" },
  { id: "CUS-04", name: "Kedai Kopi Senja", phone: "0812-7788-9900", orderCount: 1, totalSpent: 1_050_000, lastOrderAt: "2026-04-09", status: "active" },
  { id: "CUS-05", name: "Klub Futsal Garuda", phone: "0821-9988-7766", orderCount: 1, totalSpent: 1_710_000, lastOrderAt: "2026-04-06", status: "active" },
  { id: "CUS-06", name: "Andi Saputra", phone: "0878-2233-4455", orderCount: 1, totalSpent: 225_000, lastOrderAt: "2026-04-05", status: "new" },
  { id: "CUS-07", name: "SMA Negeri 3", phone: "0811-4455-6677", orderCount: 1, totalSpent: 8_640_000, lastOrderAt: "2026-04-02", status: "active" },
  { id: "CUS-08", name: "Sanggar Wayang Budaya", phone: "0813-5566-7788", orderCount: 1, totalSpent: 3_900_000, lastOrderAt: "2026-03-30", status: "new" },
];

/* ---------- Dashboard ---------- */

export const DASHBOARD_KPI = {
  baru: 3,
  pending: 8,
  selesai: 24,
  pendapatan: 12_450_000,
};

export const RECENT_ORDERS: RecentOrder[] = [
  { id: "#ELN-240518", customer: "Nadia Putri", customerType: "Kaos Komunitas", initials: "NP", date: "2026-04-12", status: "new", total: 1_250_000 },
  { id: "#ELN-240517", customer: "Rizky Pratama", customerType: "Kaos Cotton 30s", initials: "RP", date: "2026-04-11", status: "pending", total: 3_120_000 },
  { id: "#ELN-240516", customer: "Dewi Lestari", customerType: "Hoodie Fleece", initials: "DA", date: "2026-04-10", status: "accepted", total: 6_600_000 },
  { id: "#ELN-240515", customer: "Klub Futsal Garuda", customerType: "Kaos Dry-Fit", initials: "KF", date: "2026-04-09", status: "done", total: 1_710_000 },
  { id: "#ELN-240514", customer: "Kedai Kopi Senja", customerType: "Apron Kanvas", initials: "IP", date: "2026-04-08", status: "accepted", total: 1_050_000 },
];

/* ---------- Pesanan Masuk ---------- */

export const INCOMING_ORDERS: IncomingOrder[] = [
  { id: "#ELN-240518", timeLabel: "8 menit lalu", customerName: "Nadia Putri", phone: "+62 8xx-xxxx-0018", productLine: "Kaos Komunitas · 25 pcs", total: 1_250_000 },
  { id: "#ELN-240517", timeLabel: "1 jam lalu", customerName: "Rizky Pratama", phone: "+62 812-3456-7890", productLine: "Kaos Cotton Combed 30s · 36 pcs", total: 3_120_000 },
  { id: "#ELN-240516", timeLabel: "3 jam lalu", customerName: "Dewi Lestari", phone: "+62 857-1122-3344", productLine: "Hoodie Fleece · 40 pcs", total: 6_600_000 },
];
