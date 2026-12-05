"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import { CUSTOMERS, ORDERS } from "@/lib/mock/data";
import { formatRupiah, formatTanggal, initialsOf } from "@/lib/format";
import StatusBadge from "@/components/ui/StatusBadge";
import OrderDetailModal from "@/components/order/OrderDetailModal";
import RelativeTime from "@/components/ui/RelativeTime";
import { ChevronRight } from "lucide-react";
import type { Customer, Order } from "@/lib/types";

export default function PelangganPage() {
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<Customer | null>(null);
  // Detail order yang dibuka dari riwayat pesanan pelanggan (read-only, tanpa aksi ACC/REJECT
  // agar semantik is_seen tetap milik alur inbox di halaman Orderan)
  const [orderDetail, setOrderDetail] = useState<Order | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CUSTOMERS;
    return CUSTOMERS.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q),
    );
  }, [query]);

  const history = detail
    ? ORDERS.filter((o) => o.customerPhone === detail.phone)
    : [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Pelanggan" subtitle="Semua pelanggan Sablonku" />

      {/* Toolbar: pencarian + counter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex h-10 w-full items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 shadow-card focus-within:border-maroon sm:w-[360px]">
          <Search className="h-[15px] w-[15px] shrink-0 text-ink-caption" strokeWidth={1.75} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama atau nomor WhatsApp..."
            className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-caption"
          />
        </div>
        <p className="text-xs text-ink-muted">
          <span className="font-bold text-ink">{filtered.length}</span> pelanggan
        </p>
      </div>

      {/* Kartu tabel */}
      <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse">
            <thead>
              <tr className="h-[42px] bg-table-header">
                <th className="px-6 text-left text-[11px] font-semibold text-ink-muted">
                  Pelanggan
                </th>
                <th className="px-6 text-left text-[11px] font-semibold text-ink-muted">
                  WhatsApp
                </th>
                <th className="px-6 text-right text-[11px] font-semibold text-ink-muted">
                  Pesanan
                </th>
                <th className="px-6 text-right text-[11px] font-semibold text-ink-muted">
                  Total belanja
                </th>
                <th className="px-6 text-left text-[11px] font-semibold text-ink-muted">
                  Terakhir pesan
                </th>
                <th className="px-6 text-left text-[11px] font-semibold text-ink-muted">
                  Status
                </th>
                <th className="px-6 text-right text-[11px] font-semibold text-ink-muted" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="h-[68px] border-t border-line-soft">
                  <td className="px-6">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-maroon-soft text-xs font-bold text-maroon">
                        {initialsOf(c.name)}
                      </div>
                      <p className="text-[13px] font-semibold text-ink">{c.name}</p>
                    </div>
                  </td>
                  <td className="px-6 font-mono text-xs font-semibold text-maroon-muted">
                    {c.phone}
                  </td>
                  <td className="px-6 text-right font-mono text-xs font-bold text-ink">
                    {c.orderCount}
                  </td>
                  <td className="px-6 text-right font-mono text-xs font-bold text-ink">
                    {formatRupiah(c.totalSpent)}
                  </td>
                  <td className="px-6">
                    <p className="text-xs font-medium text-ink">
                      <RelativeTime iso={c.lastOrderAt} />
                    </p>
                    <p className="mt-0.5 text-[10px] text-ink-caption">
                      {formatTanggal(c.lastOrderAt)}
                    </p>
                  </td>
                  <td className="px-6">
                    <span
                      className={`inline-flex h-6 items-center justify-center rounded-full px-3 text-[11px] font-semibold leading-none ${
                        c.status === "active"
                          ? "bg-success-bg text-success-fg"
                          : "bg-maroon-soft text-maroon"
                      }`}
                    >
                      {c.status === "active" ? "Aktif" : "Baru"}
                    </span>
                  </td>
                  <td className="px-6 text-right">
                    <button
                      type="button"
                      onClick={() => setDetail(c)}
                      className="inline-flex h-[30px] items-center rounded-lg border border-line-strong bg-button-warm px-3.5 text-[11px] font-semibold text-maroon transition-colors hover:border-maroon/30 hover:bg-maroon-soft"
                    >
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-xs text-ink-muted">
                    Tidak ada pelanggan yang cocok dengan pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal detail pelanggan: profil + riwayat pesanan */}
      <Modal
        open={detail !== null}
        title="Detail Pelanggan"
        onClose={() => setDetail(null)}
        width="max-w-lg"
      >
        {detail && (
          <div className="flex flex-col gap-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-maroon-soft text-sm font-bold text-maroon">
                {initialsOf(detail.name)}
              </div>
              <div>
                <p className="text-sm font-bold text-ink">{detail.name}</p>
                <p className="mt-0.5 font-mono text-xs text-maroon-muted">{detail.phone}</p>
              </div>
              <span
                className={`ml-auto inline-flex h-6 items-center rounded-full px-3 text-[11px] font-semibold ${
                  detail.status === "active"
                    ? "bg-success-bg text-success-fg"
                    : "bg-maroon-soft text-maroon"
                }`}
              >
                {detail.status === "active" ? "Aktif" : "Baru"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-[10px] bg-surface-muted p-2.5">
                <p className="text-[10px] text-ink-muted">Total pesanan</p>
                <p className="font-mono font-bold text-ink">{detail.orderCount}</p>
              </div>
              <div className="rounded-[10px] bg-surface-muted p-2.5">
                <p className="text-[10px] text-ink-muted">Total belanja</p>
                <p className="font-mono font-bold text-ink">
                  {formatRupiah(detail.totalSpent)}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-ink-muted">
                Riwayat pesanan
              </p>
              <p className="-mt-1.5 mb-2 text-[10px] text-ink-caption">
                Klik pesanan untuk melihat detail lengkap.
              </p>
              {history.length === 0 ? (
                <p className="rounded-[10px] border border-dashed border-line-strong p-4 text-center text-ink-muted">
                  Belum ada pesanan tercatat.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {history.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setOrderDetail(o)}
                      title={`Lihat detail ${o.id}`}
                      className="flex w-full items-center justify-between rounded-[10px] bg-surface-warm p-3 text-left transition-colors hover:bg-maroon-soft"
                    >
                      <div>
                        <p className="font-mono text-xs font-bold text-maroon-muted">{o.id}</p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          {formatTanggal(o.enteredAt)} · Deadline {formatTanggal(o.deadline)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={o.status} variant="soft" />
                        <p className="font-mono text-xs font-bold text-ink">
                          {formatRupiah(o.subtotal)}
                        </p>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-caption" strokeWidth={2} />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
      {/* Modal detail order — dibuka dari riwayat pesanan pelanggan (read-only) */}
      <OrderDetailModal order={orderDetail} onClose={() => setOrderDetail(null)} />
    </div>
  );
}
