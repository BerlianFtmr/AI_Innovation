import {
  ArrowDownLeft,
  Check,
  FileText,
  Inbox,
  PackageCheck,
  Clock,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import DataContohPill from "@/components/ui/DataContohPill";
import StatusBadge from "@/components/ui/StatusBadge";
import { DASHBOARD_KPI, RECENT_ORDERS } from "@/lib/mock/data";
import { formatRupiah, formatTanggal, initialsOf } from "@/lib/format";

const KPI = [
  {
    label: "Pesanan Baru",
    value: String(DASHBOARD_KPI.baru).padStart(2, "0"),
    icon: Inbox,
    box: "bg-maroon-soft text-maroon",
    dot: "bg-maroon",
    footer: "Perlu ditinjau",
  },
  {
    label: "Pending",
    value: String(DASHBOARD_KPI.pending).padStart(2, "0"),
    icon: Clock,
    box: "bg-warn-bg text-warn-fg",
    dot: "bg-maroon-muted",
    footer: "Menunggu konfirmasi",
  },
  {
    label: "Selesai",
    value: String(DASHBOARD_KPI.selesai).padStart(2, "0"),
    icon: PackageCheck,
    box: "bg-success-bg text-success-fg",
    dot: "bg-maroon-muted",
    footer: "Pesanan terselesaikan",
  },
  {
    label: "Total Pendapatan",
    value: formatRupiah(DASHBOARD_KPI.pendapatan),
    icon: Wallet,
    box: "bg-maroon-soft text-maroon",
    dot: "bg-maroon",
    footer: "Total pendapatan",
  },
];

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Elnoss / Admin Panel"
        title="Dashboard"
        subtitle="Selamat datang, Admin Elnoss"
        right={<DataContohPill />}
      />

      {/* Grid KPI — 4 kolom */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {KPI.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="rounded-2xl border border-line bg-surface p-5 shadow-card"
            >
              <div className="flex items-start justify-between">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-[10px] ${k.box}`}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                </div>
                <ArrowDownLeft className="h-3.5 w-3.5 text-ink-caption" strokeWidth={2} />
              </div>
              <p className="mt-3 font-display text-[28px] font-normal leading-[1.2] tracking-[0.01em] text-ink">
                {k.value}
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-ink-muted">
                <span className={`h-1.5 w-1.5 rounded-full ${k.dot}`} />
                {k.footer}
              </p>
            </div>
          );
        })}
      </div>

      {/* Grid bawah: tabel terbaru + kartu kanan */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_296px]">
        {/* Tabel Pesanan Terbaru */}
        <section className="rounded-2xl border border-line bg-surface p-6 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-normal leading-[1.25] tracking-[0.01em] text-ink">
                  Pesanan Terbaru
                </h2>
                <span className="inline-flex h-[22px] items-center rounded-md bg-maroon-soft px-2 text-[11px] font-bold text-maroon">
                  {String(RECENT_ORDERS.length).padStart(2, "0")}
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-muted">Aktivitas pesanan terkini</p>
            </div>
            <Link
              href="/admin/orderan"
              className="inline-flex h-9 items-center rounded-[10px] border border-line-strong px-3.5 text-xs font-semibold text-maroon hover:bg-maroon-soft"
            >
              Lihat Semua
            </Link>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse">
              <thead>
                <tr>
                  {["Pelanggan", "No. Order", "Tanggal", "Status", "Total"].map((h, i) => (
                    <th
                      key={h}
                      className={`pb-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption ${
                        i === 4 ? "text-right" : i === 0 ? "text-left" : "text-left"
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {RECENT_ORDERS.map((r) => (
                  <tr key={r.id} className="h-16 border-t border-line-soft">
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-maroon-soft text-xs font-bold text-maroon">
                          {initialsOf(r.customer)}
                        </div>
                        <div>
                          <p className="text-[13px] font-semibold text-ink">{r.customer}</p>
                          <p className="text-[11px] text-ink-muted">{r.customerType}</p>
                        </div>
                      </div>
                    </td>
                    <td className="font-mono text-xs text-ink-soft">{r.id}</td>
                    <td className="text-xs text-ink-secondary">{formatTanggal(r.date)}</td>
                    <td>
                      <StatusBadge status={r.status} variant="soft" />
                    </td>
                    <td className="text-right text-xs font-bold tabular-nums text-ink">
                      {formatRupiah(r.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Kolom kanan: kartu promo maroon + tetap terorganisir */}
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl bg-maroon p-6 text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-white/10">
              <FileText className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </div>
            <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.08em] text-white/75">
              Elnoss Studio
            </p>
            <h3 className="mt-2 font-display text-2xl font-normal leading-[1.2] tracking-[0.01em]">
              Setiap pesanan, cerita baru.
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-white/85">
              Asisten WhatsApp mencatat pesanan, menyusun nota, dan mengonfirmasi
              pembayaran — kamu cukup fokus produksi.
            </p>
            <div className="my-4 border-t border-white/15" />
            <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-white/70">
              Sablon & Kaos Berkualitas
            </p>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-5 shadow-card">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-success-bg">
              <Check className="h-[18px] w-[18px] text-success-fg" strokeWidth={2} />
            </div>
            <div>
              <p className="text-xs font-bold text-ink">Tetap terorganisir</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">Semua dalam satu tempat.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
