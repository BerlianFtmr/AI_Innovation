const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
] as const;

/** Rp 3.120.000 */
export function formatRupiah(n: number): string {
  return `Rp ${n.toLocaleString("id-ID")}`;
}

/** 10 Apr 2026 */
export function formatTanggal(iso: string): string {
  if (!iso || iso === "-") return "-";
  // string "yyyy-mm-dd" (tanpa jam) di-parse JS sebagai UTC — paksa lokal agar tidak geser sehari
  const d = new Date(iso.includes("T") ? iso : `${iso}T00:00:00`);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** PA, DL, KK, SW — 2 huruf pertama tiap kata */
export function initialsOf(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/** "8 bulan yang lalu" — waktu relatif bahasa Indonesia */
export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const menit = Math.floor(diff / 60_000);
  if (menit < 1) return "baru saja";
  if (menit < 60) return `${menit} menit yang lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam yang lalu`;
  const hari = Math.floor(jam / 24);
  if (hari < 30) return `${hari} hari yang lalu`;
  const bulan = Math.floor(hari / 30);
  if (bulan < 12) return `${bulan} bulan yang lalu`;
  const tahun = Math.floor(bulan / 12);
  return `${tahun} tahun yang lalu`;
}
