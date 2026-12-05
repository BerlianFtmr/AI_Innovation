import { ArrowRight, CheckCheck, Inbox, LogOut } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import DataContohPill from "@/components/ui/DataContohPill";
import { INCOMING_ORDERS } from "@/lib/mock/data";
import { formatRupiah } from "@/lib/format";

export default function PesananMasukPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Elnoss / Admin Panel"
        title="Pesanan Masuk"
        subtitle="Order baru yang belum Anda lihat"
        right={<DataContohPill />}
      />

      {/* Kartu utama */}
      <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        {/* Header kartu */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-maroon-soft">
              <Inbox className="h-5 w-5 text-maroon" strokeWidth={1.75} />
            </div>
            <div>
              <h2 className="font-display text-xl font-normal leading-[1.25] tracking-[0.01em] text-ink">
                Pesanan baru
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Belum ada pesanan asli — menampilkan data contoh
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-xs font-medium text-ink-strong hover:bg-canvas"
            >
              <LogOut className="h-3.5 w-3.5 text-ink-secondary" strokeWidth={1.75} />
              Keluar
            </button>
            <button
              type="button"
              disabled
              className="inline-flex h-9 cursor-not-allowed items-center gap-1.5 rounded-[10px] border border-line-strong px-3.5 text-xs text-ink-caption"
            >
              <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
              Tandai Semua Dibaca
            </button>
          </div>
        </div>

        {/* Strip info */}
        <div className="border-y border-line-strong bg-banner px-6 py-2.5">
          <p className="text-[11px] text-ink-muted">
            Data contoh untuk melihat desain. Tombol pesanan aktif saat ada pesanan asli.
          </p>
        </div>

        {/* Feed item pesanan */}
        <div>
          {INCOMING_ORDERS.map((o) => (
            <div
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-4 border-b border-line-soft px-6 py-6 last:border-0"
            >
              <div className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-maroon" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[13px] font-bold text-ink">{o.id}</span>
                    <span className="inline-flex h-5 items-center rounded-full bg-maroon-soft px-2.5 text-[10px] font-semibold text-maroon">
                      Baru
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-caption">{o.timeLabel}</p>
                  <p className="mt-2.5 text-[13px] font-semibold text-ink">{o.customerName}</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">{o.phone}</p>
                  <p className="mt-2 text-xs text-ink-secondary">{o.productLine}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-3">
                <p className="text-[13px] font-bold tabular-nums text-ink">
                  {formatRupiah(o.total)}
                </p>
                <button
                  type="button"
                  disabled
                  className="inline-flex h-9 cursor-not-allowed items-center gap-1.5 rounded-[10px] border border-line-strong px-3.5 text-xs text-ink-caption"
                >
                  Lihat Detail
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
