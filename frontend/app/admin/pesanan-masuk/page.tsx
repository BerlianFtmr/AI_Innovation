"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCheck, Inbox, LogOut } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import DataContohPill from "@/components/ui/DataContohPill";
import OrderDetailModal from "@/components/order/OrderDetailModal";
import RejectModal from "@/components/order/RejectModal";
import { INCOMING_LABELS, ORDERS } from "@/lib/mock/data";
import type { Order } from "@/lib/types";
import { formatRupiah } from "@/lib/format";

/**
 * Alur: Pesanan Masuk = pesanan yang BELUM di-ACC/REJECT owner (status new/pending).
 * Setelah diputuskan, pesanan hilang dari sini dan tampil di Orderan.
 */
export default function PesananMasukPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>(ORDERS);
  const [detail, setDetail] = useState<Order | null>(null);
  const [rejecting, setRejecting] = useState<Order | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Feed: hanya pesanan yang belum diputuskan
  const feed = orders.filter((o) => o.status === "new" || o.status === "pending");
  const unreadCount = feed.filter((o) => !o.isSeen).length;

  const patch = (id: string, data: Partial<Order>) =>
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...data } : o)));

  const acc = (id: string) => {
    patch(id, { status: "accepted", paymentStatus: "unconfirmed", isSeen: true });
    setDetail(null);
    setToast(`${id} disetujui — nota PDF + QRIS lunas dikirim ke pelanggan via bot.`);
  };

  const reject = (order: Order, reason: string) => {
    patch(order.id, { status: "rejected", rejectReason: reason, isSeen: true });
    setRejecting(null);
    setToast(`Bot mengirim alasan penolakan ${order.id} + tawaran revisi ke pelanggan.`);
  };

  const tandaiSemua = () => {
    setOrders((prev) => prev.map((o) => ({ ...o, isSeen: true })));
    setToast("Semua pesanan telah ditandai dibaca.");
  };

  const productLine = (o: Order) =>
    o.items.map((it) => `${it.product} · ${it.qty} pcs`).join(", ");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Elnoss / Admin Panel"
        title="Pesanan Masuk"
        subtitle="Pesanan baru yang belum Anda ACC / REJECT"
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
                {feed.length} pesanan menunggu keputusan Anda
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-xs font-medium text-ink-strong hover:bg-canvas"
            >
              <LogOut className="h-3.5 w-3.5 text-ink-secondary" strokeWidth={1.75} />
              Keluar
            </button>
            <button
              type="button"
              onClick={tandaiSemua}
              disabled={unreadCount === 0}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3.5 text-xs font-medium ${
                unreadCount === 0
                  ? "cursor-not-allowed border-line-strong text-ink-caption"
                  : "border-line-strong text-ink hover:bg-canvas"
              }`}
            >
              <CheckCheck
                className={`h-3.5 w-3.5 ${unreadCount === 0 ? "text-ink-caption" : "text-success-fg"}`}
                strokeWidth={1.75}
              />
              Tandai Semua Dibaca
            </button>
          </div>
        </div>

        {/* Strip info */}
        <div className="border-y border-line-strong bg-banner px-6 py-2.5">
          <p className="text-[11px] text-ink-muted">
            Data contoh untuk melihat desain. Setelah pesanan di-ACC / REJECT, pesanan pindah
            ke menu Orderan.
          </p>
        </div>

        {/* Feed item pesanan */}
        <div>
          {feed.map((o) => (
            <div
              key={o.id}
              className="flex flex-wrap items-center justify-between gap-4 border-b border-line-soft px-6 py-6 last:border-0"
            >
              <div className="flex gap-3">
                <span
                  className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${
                    o.isSeen ? "bg-transparent" : "bg-maroon"
                  }`}
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[13px] font-bold text-ink">{o.id}</span>
                    <span
                      className={`inline-flex h-5 items-center rounded-full px-2.5 text-[10px] font-semibold ${
                        o.status === "new"
                          ? "bg-maroon-soft text-maroon"
                          : "bg-warn-bg text-warn-fg"
                      }`}
                    >
                      {o.status === "new" ? "Baru" : "Pending"}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-caption">
                    {INCOMING_LABELS[o.id] ?? o.enteredAt}
                  </p>
                  <p className="mt-2.5 text-[13px] font-semibold text-ink">{o.customerName}</p>
                  <p className="mt-0.5 text-[11px] text-ink-muted">{o.customerPhone}</p>
                  <p className="mt-2 text-xs text-ink-secondary">{productLine(o)}</p>
                </div>
              </div>
              <div className="flex flex-col items-end gap-3">
                <p className="text-[13px] font-bold tabular-nums text-ink">
                  {formatRupiah(o.subtotal)}
                </p>
                <button
                  type="button"
                  onClick={() => setDetail(o)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line-strong px-3.5 text-xs font-medium text-ink-strong transition-colors hover:border-maroon/30 hover:bg-maroon-soft"
                >
                  Lihat Detail
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          ))}
          {feed.length === 0 && (
            <p className="px-6 py-12 text-center text-xs text-ink-muted">
              Tidak ada pesanan baru — semua sudah diputuskan. Cek menu Orderan.
            </p>
          )}
        </div>
      </section>

      {/* Modal detail (bersama dengan Orderan) */}
      <OrderDetailModal
        order={detail}
        onClose={() => setDetail(null)}
        onAcc={acc}
        onReject={(o) => {
          setDetail(null);
          setRejecting(o);
        }}
      />

      {/* Modal alasan REJECT (bersama dengan Orderan) */}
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
