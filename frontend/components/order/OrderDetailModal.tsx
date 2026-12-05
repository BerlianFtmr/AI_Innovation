"use client";

import Modal from "@/components/ui/Modal";
import StatusBadge from "@/components/ui/StatusBadge";
import type { Order } from "@/lib/types";
import { formatRupiah, formatTanggal } from "@/lib/format";

interface Props {
  order: Order | null;
  onClose: () => void;
  /** Jika disediakan, tombol ACC/REJECT tampil untuk order yang belum diputuskan (new/pending) */
  onAcc?: (id: string) => void;
  onReject?: (order: Order) => void;
}

/**
 * Modal detail pesanan — dipakai bersama oleh halaman
 * Pesanan Masuk & Orderan (keputusan: Detail = modal, bukan pindah halaman).
 */
export default function OrderDetailModal({ order, onClose, onAcc, onReject }: Props) {
  if (!order) return null;
  const actionable = (order.status === "new" || order.status === "pending") && onAcc && onReject;

  return (
    <Modal open title={`Detail ${order.id}`} onClose={onClose} width="max-w-lg">
      <div className="flex flex-col gap-4 text-xs">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-ink">{order.customerName}</p>
            <p className="mt-0.5 text-[11px] text-ink-muted">{order.customerPhone}</p>
          </div>
          <StatusBadge status={order.status} />
        </div>

        <div className="rounded-[10px] bg-surface-warm p-3">
          {order.items.map((it, i) => (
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
            <p className="font-mono font-semibold text-ink">{formatTanggal(order.enteredAt)}</p>
          </div>
          <div className="rounded-[10px] bg-surface-muted p-2.5">
            <p className="text-[10px] text-ink-muted">Deadline</p>
            <p className="font-mono font-semibold text-ink">{formatTanggal(order.deadline)}</p>
          </div>
          <div className="rounded-[10px] bg-surface-muted p-2.5">
            <p className="text-[10px] text-ink-muted">Estimasi selesai</p>
            <p className="font-mono font-semibold text-ink">
              {order.estimate ? formatTanggal(order.estimate) : "-"}
            </p>
          </div>
          <div className="rounded-[10px] bg-surface-muted p-2.5">
            <p className="text-[10px] text-ink-muted">Total (lunas, tanpa DP)</p>
            <p className="font-mono font-bold text-maroon">{formatRupiah(order.subtotal)}</p>
          </div>
        </div>

        {order.rejectReason && (
          <div className="rounded-xl border border-danger-alert-border bg-danger-alert-bg px-3.5 py-2.5">
            <p className="text-[11px] leading-relaxed text-danger">
              Alasan penolakan: {order.rejectReason}
            </p>
          </div>
        )}

        {actionable && (
          <div className="flex gap-2 border-t border-line-soft pt-4">
            <button
              type="button"
              onClick={() => onAcc!(order.id)}
              className="h-[38px] flex-1 rounded-[10px] bg-maroon text-xs font-semibold text-white hover:bg-maroon-dark"
            >
              ✓ ACC
            </button>
            <button
              type="button"
              onClick={() => onReject!(order)}
              className="h-[38px] flex-1 rounded-[10px] border border-danger-soft bg-surface text-xs font-semibold text-danger hover:bg-danger-alert-bg"
            >
              ✕ REJECT
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
