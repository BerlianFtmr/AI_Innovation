"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import OrderCard from "@/components/order/OrderCard";
import OrderDetailModal from "@/components/order/OrderDetailModal";
import RejectModal from "@/components/order/RejectModal";
import NotaPreviewModal from "@/components/nota/NotaPreviewModal";
import { ORDERS, PRODUCTS } from "@/lib/mock/data";
import type { Order, OrderStatus } from "@/lib/types";
import { hitungEstimasi } from "@/lib/estimasi";
import { formatTanggal } from "@/lib/format";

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
  const [nota, setNota] = useState<Order | null>(null);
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

  const unreadCount = orders.filter((o) => !o.isSeen).length;

  /* ---------- Aksi ---------- */
  // Owner membuka detail → is_seen=true, dan status `new` → `pending`
  // (selaras dengan backend: PATCH /api/orders/{order_no}/seen)
  const openDetail = (o: Order) => {
    if (!o.isSeen) {
      patch(o.id, { isSeen: true, status: o.status === "new" ? "pending" : o.status });
      setDetail({ ...o, isSeen: true, status: o.status === "new" ? "pending" : o.status });
      return;
    }
    setDetail(o);
  };
  const acc = (id: string) => {
    // FR-07 (demo): estimasi selesai dihitung saat ACC — kapasitas harian + antrean pesanan aktif.
    // Di produksi: backend yang menghitung (PATCH /api/orders/{order_no}/status) dengan rumus sama (lib/estimasi.ts).
    const target = orders.find((o) => o.id === id);
    const estimate = target ? hitungEstimasi(target, orders, PRODUCTS) : null;
    patch(id, { status: "accepted", paymentStatus: "unconfirmed", isSeen: true, estimate });
    setToast(
      estimate
        ? `${id} disetujui — estimasi selesai ${formatTanggal(estimate)}; nota PDF + QRIS lunas dikirim ke pelanggan via bot.`
        : `${id} disetujui — nota PDF + QRIS lunas dikirim ke pelanggan via bot.`,
    );
  };

  const reject = (order: Order, reason: string) => {
    patch(order.id, { status: "rejected", rejectReason: reason, isSeen: true });
    setToast(`Bot mengirim alasan penolakan ${order.id} + tawaran revisi ke pelanggan.`);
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
      <PageHeader
        title="Orderan"
        subtitle="Semua pesanan pelanggan"
        right={
          unreadCount > 0 ? (
            <span className="inline-flex h-8 items-center gap-2 rounded-full border border-line bg-surface px-3.5 text-[11px] text-ink-strong shadow-card">
              <span className="h-1.5 w-1.5 rounded-full bg-maroon" />
              {unreadCount} pesanan belum dibaca
            </span>
          ) : undefined
        }
      />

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
            onReject={(o) => setRejecting(o)}
            onDetail={openDetail}
            onSudahMasuk={sudahMasuk}
            onBelumMasuk={belumMasuk}
            onSelesai={selesai}
            onNota={setNota}
          />
        ))}
        {filtered.length === 0 && (
          <p className="col-span-full rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center text-xs text-ink-muted">
            Tidak ada pesanan yang cocok dengan filter.
          </p>
        )}
      </div>

      {/* Modal detail pesanan (dipakai bersama dengan Pesanan Masuk) */}
      <OrderDetailModal
        order={detail}
        onClose={() => setDetail(null)}
        onAcc={acc}
        onReject={(o) => {
          setDetail(null);
          setRejecting(o);
        }}
        onLihatNota={(o) => {
          setDetail(null);
          setNota(o);
        }}
      />

      {/* Modal nota + QRIS */}
      <NotaPreviewModal order={nota} onClose={() => setNota(null)} />

      {/* Modal alasan REJECT (dipakai bersama dengan Pesanan Masuk) */}
      <RejectModal
        key={rejecting?.id ?? "none"}
        order={rejecting}
        onClose={() => setRejecting(null)}
        onConfirm={reject}
      />

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[60] max-w-sm rounded-full bg-ink px-4 py-2.5 text-xs text-white shadow-float">
          {toast}
        </div>
      )}
    </div>
  );
}
