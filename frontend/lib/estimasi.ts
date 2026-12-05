import type { Order, Product } from "./types";

/**
 * Kalkulasi Estimasi Tanggal Selesai — FR-07 (implementasi DEMO di frontend).
 *
 * Di arsitektur asli perhitungan ini milik BACKEND (Tim A, Python) saat ACC:
 *   estimasi = tanggal ACC + hari antrean (production_queue) + hari produksi pesanan (+ buffer)
 * Logika di sini sengaja dibuat sama persis agar backend tinggal meniru, dan demo
 * tetap hidup tanpa backend. Basis tanggal demo = tanggal masuk order (bukan tanggal
 * ACC nyata) supaya konsisten dengan data contoh yang bertanggal April 2026.
 *
 * Rumus (SRS FR-07):
 *   hari_produksi(item) = ceil(qty ÷ kapasitas_harian_produk)
 *   hari_antrean        = Σ hari_produksi semua pesanan aktif di depannya (new/pending/accepted)
 *   estimasi            = basis + hari_antrean + Σ hari_produksi item + 1 hari buffer
 *   FR-07.2             = jika estimasi > deadline → peringatkan & tawarkan tanggal realistis
 */

/** Default bila produk tidak dikenal (mengikuti contoh skema: 50 pcs/hari) */
const KAPASITAS_DEFAULT = 50;

/** Kapasitas harian produk — exact match dulu, lalu fallback kata kunci nama */
export function kapasitasHarian(name: string, products: Product[]): number {
  const n = name.toLowerCase();
  const exact = products.find((p) => p.name.toLowerCase() === n);
  if (exact) return exact.dailyCapacity;
  if (n.includes("hoodie")) return products.find((p) => p.name.toLowerCase().includes("hoodie"))?.dailyCapacity ?? 45;
  if (n.includes("totebag")) return products.find((p) => p.name.toLowerCase().includes("totebag"))?.dailyCapacity ?? 80;
  if (n.includes("apron") || n.includes("aksesori")) return 80;
  if (n.includes("kaos")) return products.find((p) => p.name.toLowerCase().includes("kaos"))?.dailyCapacity ?? 120;
  return KAPASITAS_DEFAULT;
}

/** Hari produksi satu item = ceil(qty ÷ kapasitas harian), minimal 1 hari */
export function hariProduksiItem(qty: number, kapasitas: number): number {
  return Math.max(1, Math.ceil(qty / Math.max(1, kapasitas)));
}

/** Total hari produksi seluruh item sebuah pesanan (satu jalur produksi — sekuensial) */
function hariProduksiOrder(order: Order, products: Product[]): number {
  return order.items.reduce(
    (sum, it) => sum + hariProduksiItem(it.qty, kapasitasHarian(it.product, products)),
    0,
  );
}

/** FR-07: hitung tanggal estimasi selesai (ISO yyyy-mm-dd) untuk sebuah pesanan */
export function hitungEstimasi(order: Order, allOrders: Order[], products: Product[]): string {
  const hariAntrean = allOrders
    .filter(
      (o) =>
        o.id !== order.id &&
        (o.status === "new" || o.status === "pending" || o.status === "accepted"),
    )
    .reduce((sum, o) => sum + hariProduksiOrder(o, products), 0);

  const totalHari = hariAntrean + hariProduksiOrder(order, products) + 1; // +1 buffer

  // Format manual (bukan toISOString) agar tidak tergeser timezone — hasil lokal yyyy-mm-dd
  const d = new Date(`${order.enteredAt}T00:00:00`);
  d.setDate(d.getDate() + totalHari);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/** FR-07.2: true jika estimasi melewati deadline pesanan */
export function lewatDeadline(order: Order): boolean {
  if (!order.estimate || !order.deadline) return false;
  return order.estimate > order.deadline; // ISO yyyy-mm-dd aman dibandingkan string
}
