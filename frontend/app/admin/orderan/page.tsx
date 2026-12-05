"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import OrderCard from "@/components/order/OrderCard";
import Modal from "@/components/ui/Modal";
import StatusBadge from "@/components/ui/StatusBadge";
import { ORDERS } from "@/lib/mock/data";
import type { Order, OrderStatus } from "@/lib/types";
import { formatRupiah, formatTanggal } from "@/lib/format";

type Tab = "semua" | OrderStatus;

const TABS: Array<{ key: Tab; label: string }> = [
  { key: "semua", label: "Semua" },
  { key: "new", label: "Baru" },
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Disetujui" },
  { key: "rejected", label: "Ditolak" },
  { key: "done", label: "Selesai" },
];

export default function OrderanPage() {
  const [orders, setOrders] = useState<Order[]>(ORDERS);
  const [tab, setTab] = useState<Tab>("semua");
  const [query, setQuery] = useState("");

  const [detail, setDetail] = useState<Order | null>(null);
  const [rejecting, setRejecting] = useState<Order | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const patch = (id: string, data: Partial<Order>) =>
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...data } : o)));

  const counts = useMemo(() => {
    const c: Record<Tab, number> = {
      semua: orders.length,
      new: 0, pending: 0, accepted: 0, rejected: 0, done: 0,
    };
    for (const o of orders) c[o.status] += 1;
    return c;
  }, [orders]);

  const filtered = orders.filter((o) => {
    if (tab !== "semua" && o.status !== tab) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q);
  });

  /* ---------- Aksi ---------- */
  const acc = (id: string) => {
    patch(id, { status: "accepted", paymentStatus: "unconfirmed" });
    setToast(`${id} disetujui — nota PDF + QRIS lunas dikirim ke pelanggan via bot.`);
  };

  const openReject = (order: Order) => {
    setRejecting(order);
    setRejectReason("");
  };

  const confirmReject = () => {
    if (!rejecting || !rejectReason.trim()) return;
    patch(rejecting.id, { status: "rejected", rejectReason: rejectReason.trim() });
    setToast(`Bot mengirim alasan penolakan ${rejecting.id} + tawaran revisi ke pelanggan.`);
    setRejecting(null);
  };

  const sudahMasuk = (id: string) => {
    patch(id, { paymentStatus: "confirmed" });
    setToast(`Pembayaran ${id} dikonfirmasi — bot mengirim konfirmasi + estimasi selesai.`);
  };

  const belumMasuk = (id: string) => {
    setToast(`Bot mengirim pesan: pembayaran ${id} belum diterima, silakan cek kembali.`);
  };

  const selesai = (id: string) => {
    patch(id, { status: "done" });
    setToast(`${id} selesai — bot mengirim notifikasi ke pelanggan (lunas via QRIS).`);
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Orderan" subtitle="Semua pesanan pelanggan" />

      {/* Filter & Search bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3.5 shadow-card lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`inline-flex h-[34px] items-center gap-1.5 rounded-full px-3 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-maroon/30 ${
                  active
                    ? "bg-maroon font-semibold text-white"
                    : "font-medium text-ink-secondary hover:bg-canvas"
                }`}
              >
                {t.label}
                <span
                  className={`inline-flex h-[18px] items-center rounded-full px-1.5 text-[10px] font-bold leading-none ${
                    active ? "bg-maroon-tint text-white" : "bg-surface-muted text-ink-soft"
                  }`}
                >
                  {counts[t.key]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex h-[38px] w-full items-center gap-2 rounded-full border border-line-strong bg-surface-warm px-3.5 focus-within:border-maroon lg:w-[280px]">
          <Search className="h-3.5 w-3.5 shrink-0 text-ink-caption" strokeWidth={1.75} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nomor order / nama pelanggan"
            className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-caption"
          />
        </div>
      </div>

      {/* Grid kartu order */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {filtered.map((o) => (
          <OrderCard
            key={o.id}
            order={o}
            onAcc={acc}
            onReject={openReject}
            onDetail={setDetail}
            onSudahMasuk={sudahMasuk}
            onBelumMasuk={belumMasuk}
            onSelesai={selesai}
          />
        ))}
        {filtered.length === 0 && (
          <p className="col-span-full rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center text-xs text-ink-muted">
            Tidak ada pesanan yang cocok dengan filter.
          </p>
        )}
      </div>

      {/* Modal alasan REJECT */}
      <Modal
        open={rejecting !== null}
        title={`Tolak ${rejecting?.id ?? ""}`}
        onClose={() => setRejecting(null)}
      >
        <p className="text-xs text-ink-muted">
          Alasan akan dikirim otomatis oleh bot ke {rejecting?.customerName} beserta tawaran
          revisi pesanan.
        </p>
        <textarea
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          rows={4}
          placeholder="Contoh: Jumlah di bawah minimum order (12 pcs)."
          className="mt-3 w-full rounded-[10px] border border-line-strong bg-surface-warm p-3 text-xs text-ink outline-none focus:border-maroon"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setRejecting(null)}
            className="h-[38px] rounded-[10px] border border-line-strong bg-surface px-4 text-xs font-semibold text-ink-secondary hover:bg-canvas"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={confirmReject}
            disabled={!rejectReason.trim()}
            className="h-[38px] rounded-[10px] bg-danger px-4 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Tolak Pesanan
          </button>
        </div>
      </Modal>

      {/* Modal detail pesanan */}
      <Modal
        open={detail !== null}
        title={`Detail ${detail?.id ?? ""}`}
        onClose={() => setDetail(null)}
        width="max-w-lg"
      >
        {detail && (
          <div className="flex flex-col gap-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-ink">{detail.customerName}</p>
                <p className="mt-0.5 text-[11px] text-ink-muted">{detail.customerPhone}</p>
              </div>
              <StatusBadge status={detail.status} />
            </div>

            <div className="rounded-[10px] bg-surface-warm p-3">
              {detail.items.map((it, i) => (
                <p key={i} className={i > 0 ? "mt-1.5" : ""}>
                  <span className="font-semibold text-ink">{it.product}</span>
                  <span className="text-ink-muted">
                    {" "}
                    — {it.color} · {it.size} ×{it.qty}
                    {!it.hasDesign && " · Tanpa desain"}
                  </span>
                </p>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-[10px] bg-surface-muted p-2.5">
                <p className="text-[10px] text-ink-muted">Masuk</p>
                <p className="font-mono font-semibold text-ink">
                  {formatTanggal(detail.enteredAt)}
                </p>
              </div>
              <div className="rounded-[10px] bg-surface-muted p-2.5">
                <p className="text-[10px] text-ink-muted">Deadline</p>
                <p className="font-mono font-semibold text-ink">
                  {formatTanggal(detail.deadline)}
                </p>
              </div>
              <div className="rounded-[10px] bg-surface-muted p-2.5">
                <p className="text-[10px] text-ink-muted">Estimasi selesai</p>
                <p className="font-mono font-semibold text-ink">
                  {detail.estimate ? formatTanggal(detail.estimate) : "-"}
                </p>
              </div>
              <div className="rounded-[10px] bg-surface-muted p-2.5">
                <p className="text-[10px] text-ink-muted">Total (lunas, tanpa DP)</p>
                <p className="font-mono font-bold text-maroon">
                  {formatRupiah(detail.subtotal)}
                </p>
              </div>
            </div>

            {detail.rejectReason && (
              <div className="rounded-xl border border-danger-alert-border bg-danger-alert-bg px-3.5 py-2.5">
                <p className="text-[11px] leading-relaxed text-danger">
                  Alasan penolakan: {detail.rejectReason}
                </p>
              </div>
            )}

            {detail.status === "pending" && (
              <div className="flex gap-2 border-t border-line-soft pt-4">
                <button
                  type="button"
                  onClick={() => {
                    acc(detail.id);
                    setDetail(null);
                  }}
                  className="h-[38px] flex-1 rounded-[10px] bg-maroon text-xs font-semibold text-white hover:bg-maroon-dark"
                >
                  ✓ ACC
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDetail(null);
                    openReject(detail);
                  }}
                  className="h-[38px] flex-1 rounded-[10px] border border-danger-soft bg-surface text-xs font-semibold text-danger hover:bg-danger-alert-bg"
                >
                  ✕ REJECT
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] max-w-sm rounded-full bg-ink px-4 py-2.5 text-xs text-white shadow-float">
          {toast}
        </div>
      )}
    </div>
  );
}
