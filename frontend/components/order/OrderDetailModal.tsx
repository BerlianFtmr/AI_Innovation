"use client";

import { FileText, ImageOff } from "lucide-react";
import Modal from "@/components/ui/Modal";
import StatusBadge from "@/components/ui/StatusBadge";
import type { Order } from "@/lib/types";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { productImageFor } from "@/lib/products";
import { lewatDeadline } from "@/lib/estimasi";

interface Props {
  order: Order | null;
  onClose: () => void;
  /** Jika disediakan, tombol ACC/REJECT tampil untuk order yang belum diputuskan (new/pending) */
  onAcc?: (id: string) => void;
  onReject?: (order: Order) => void;
  /** Jika disediakan, tombol "Lihat Nota & QRIS" tampil untuk order accepted/done */
  onLihatNota?: (order: Order) => void;
}

/**
 * Modal detail pesanan — dipakai bersama oleh halaman
 * Pesanan Masuk & Orderan (keputusan: Detail = modal, bukan pindah halaman).
 */
export default function OrderDetailModal({ order, onClose, onAcc, onReject, onLihatNota }: Props) {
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

        <div className="flex flex-col gap-2.5 rounded-[10px] bg-surface-warm p-3">
          {order.items.map((it, i) => (
            <div key={i} className="flex items-center gap-2.5">
              {it.hasDesign ? (
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-line-strong">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={productImageFor(it.product) ?? "/products/kaos.svg"}
                    alt={it.product}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-maroon-soft">
                  <ImageOff className="h-4 w-4 text-maroon-muted" strokeWidth={1.75} />
                </div>
              )}
              <p>
                <span className="font-semibold text-ink">{it.product}</span>
                <span className="text-ink-muted">
                  {" "}
                  — {it.color} · {it.size} ×{it.qty}
                  {!it.hasDesign && " · Tanpa desain"}
                </span>
              </p>
            </div>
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

        {lewatDeadline(order) && (
          <div className="rounded-[10px] border border-danger-soft bg-danger-alert-bg px-3 py-2">
            <p className="text-[10.5px] leading-relaxed text-danger">
              ⚠ Estimasi selesai ({formatTanggal(order.estimate!)}) melewati deadline —
              tawarkan tanggal realistis ke pelanggan (FR-07.2).
            </p>
          </div>
        )}

        {(order.status === "accepted" || order.status === "done") && onLihatNota && (
          <button
            type="button"
            onClick={() => onLihatNota(order)}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] border border-line-strong bg-surface text-xs font-semibold text-maroon hover:bg-maroon-soft"
          >
            <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
            Lihat Nota & QRIS
          </button>
        )}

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
