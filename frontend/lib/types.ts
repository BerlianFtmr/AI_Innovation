export type OrderStatus = "new" | "pending" | "accepted" | "rejected" | "done";
export type PaymentStatus = "unconfirmed" | "confirmed";

export interface OrderItem {
  product: string;
  color: string;
  size: string;
  qty: number;
  /** false = placeholder "Tanpa desain" */
  hasDesign: boolean;
}

export interface Order {
  id: string; // ORD-0012
  status: OrderStatus;
  isSeen: boolean;
  enteredAt: string; // ISO date
  customerName: string;
  customerPhone: string;
  items: OrderItem[];
  subtotal: number; // total rupiah (lunas, tanpa DP)
  deadline: string; // ISO date | "-"
  estimate: string | null; // ISO date | null
  rejectReason?: string;
  paymentStatus?: PaymentStatus;
}

export type ProductCategory = "Kaos" | "Hoodie" | "Aksesori";

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  description: string;
  colors: string[];
  sizes: string[];
  pricePerUnit: number;
  printCostPerUnit: number;
  dailyCapacity: number;
  active: boolean;
  /** Gambar produk (data URL dari upload owner; fallback ke aset SVG bawaan) */
  image?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string; // ISO date
  status: "active" | "new";
}

/** Baris ringkas untuk tabel Pesanan Terbaru di Dashboard */
export interface RecentOrder {
  id: string; // ORD-0012
  customer: string;
  customerType: string;
  date: string; // ISO
  status: OrderStatus;
  total: number;
}
