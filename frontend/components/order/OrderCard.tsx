"use client";

import { Calendar, Check, Clock, Eye, FileText, ImageOff, MessageCircle, X } from "lucide-react";
import type { Order } from "@/lib/types";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { productImageFor } from "@/lib/products";
import StatusBadge, { PaymentBadge } from "@/components/ui/StatusBadge";

interface Props {
  order: Order;
  onAcc: (id: string) => void;
  onReject: (order: Order) => void;
  onDetail: (order: Order) => void;
  onSudahMasuk: (id: string) => void;
  onBelumMasuk: (id: string) => void;
  onSelesai: (id: string) => void;
  onNota: (order: Order) => void;
}

export default function OrderCard({
  order,
  onAcc,
  onReject,
  onDetail,
  onSudahMasuk,
  onBelumMasuk,
  onSelesai,
  onNota,
}: Props) {
  const totalQty = order.items.reduce((s, it) => s + it.qty, 0);

  const btnBase =
    "flex h-[38px] items-center justify-center gap-1.5 rounded-[10px] text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-maroon/30";
  const btnDetail = `${btnBase} w-[88px] border border-line-strong bg-button-warm font-medium text-ink-strong hover:bg-maroon-soft`;

  return (
    <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
      {/* 1. Header kartu */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {!order.isSeen && (
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-maroon"
              title="Pesanan belum dibaca owner"
            />
          )}
          <span className="font-mono text-[13px] font-bold tracking-[0.02em] text-maroon-muted">
            {order.id}
          </span>
          <StatusBadge status={order.status} />
        </div>
        <p className="text-[11px] text-ink-caption">
          Masuk{" "}
          <span className="font-mono font-semibold text-ink">
            {formatTanggal(order.enteredAt)}
          </span>
        </p>
      </div>

      {/* 2. Info pelanggan */}
      <div className="mt-3.5">
        <p className="text-sm font-bold text-ink">{order.customerName}</p>
        <p className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-muted">
          <MessageCircle className="h-3 w-3" strokeWidth={1.75} />
          {order.customerPhone}
        </p>
      </div>

      {/* 3. Daftar item produk */}
      <div className="mt-3 flex flex-col gap-2">
        {order.items.map((item, i) => (
          <div key={i} className="flex items-center gap-3">
            {item.hasDesign ? (
              <div className="h-[52px] w-[52px] shrink-0 overflow-hidden rounded-lg border border-line-strong">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={productImageFor(item.product) ?? "/products/kaos.svg"}
                  alt={item.product}
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex h-[52px] w-[52px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border border-line-strong bg-surface-muted">
                <ImageOff className="h-[18px] w-[18px] text-ink-muted" strokeWidth={1.75} />
                <span className="text-[8px] leading-none text-ink-muted">Tanpa desain</span>
              </div>
            )}
            <div>
              <p className="text-xs font-semibold text-ink">{item.product}</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {item.color} · {item.size} ×{item.qty}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* 4. Ringkasan harga & jadwal */}
      <div className="mt-3 border-t border-line-soft pt-3">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[11px] text-ink-muted">Subtotal · {totalQty} pcs</p>
            <p className="font-mono text-[13px] font-bold text-ink">
              {formatRupiah(order.subtotal)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-ink-muted">Total harga</p>
            <p className="font-mono text-base font-bold text-maroon">
              {formatRupiah(order.subtotal)}
            </p>
          </div>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <div className="flex items-center gap-2 rounded-[10px] bg-surface-muted px-3 py-2.5">
            <Calendar className="h-3 w-3 shrink-0 text-ink-muted" strokeWidth={1.75} />
            <div>
              <p className="text-[10px] leading-tight text-ink-muted">Deadline</p>
              <p className="font-mono text-[11px] font-semibold text-ink">
                {formatTanggal(order.deadline)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-[10px] bg-surface-muted px-3 py-2.5">
            <Clock className="h-3 w-3 shrink-0 text-ink-muted" strokeWidth={1.75} />
            <div>
              <p className="text-[10px] leading-tight text-ink-muted">Estimasi selesai</p>
              <p className="font-mono text-[11px] font-semibold text-ink">
                {order.estimate ? formatTanggal(order.estimate) : "-"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 5a. Blok kondisional: verifikasi pembayaran (DISETUJUI) */}
      {order.status === "accepted" && (
        <div className="mt-3 rounded-xl border border-line bg-[#FAF8F5] p-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-semibold text-ink">Pembayaran</p>
            <PaymentBadge status={order.paymentStatus ?? "unconfirmed"} />
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSudahMasuk(order.id)}
              className="flex h-[34px] items-center justify-center gap-1.5 rounded-lg bg-success text-[11px] font-semibold text-white hover:bg-[#156237]"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2} />
              Sudah Masuk
            </button>
            <button
              type="button"
              onClick={() => onBelumMasuk(order.id)}
              className="flex h-[34px] items-center justify-center gap-1.5 rounded-lg border border-danger-strong bg-surface text-[11px] font-semibold text-danger hover:bg-danger-alert-bg"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
              Belum Masuk
            </button>
          </div>
          <button
            type="button"
            onClick={() => onNota(order)}
            className="mt-2 flex h-7 w-full items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-surface text-[10px] font-semibold text-maroon hover:bg-maroon-soft"
          >
            <FileText className="h-3 w-3" strokeWidth={1.75} />
            Lihat Nota & QRIS
          </button>
        </div>
      )}

      {/* 5b. Blok kondisional: alasan penolakan (DITOLAK) */}
      {order.status === "rejected" && (
        <div className="mt-3 rounded-xl border border-danger-alert-border bg-danger-alert-bg px-3.5 py-2.5">
          <p className="text-[11px] leading-relaxed text-danger">
            Alasan penolakan: {order.rejectReason}
          </p>
        </div>
      )}

      {/* 5c. Footer tombol per varian status */}
      {order.status === "pending" ? (
        <div className="mt-3.5 flex gap-2 border-t border-line-soft pt-3.5">
          <button
            type="button"
            onClick={() => onAcc(order.id)}
            className={`${btnBase} flex-1 bg-maroon text-white hover:bg-maroon-dark`}
          >
            <Check className="h-3.5 w-3.5" strokeWidth={2} />
            ACC
          </button>
          <button
            type="button"
            onClick={() => onReject(order)}
            className={`${btnBase} flex-1 border border-danger-soft bg-surface text-danger hover:bg-danger-alert-bg`}
          >
            <X className="h-3.5 w-3.5" strokeWidth={2} />
            REJECT
          </button>
          <button type="button" onClick={() => onDetail(order)} className={btnDetail}>
            <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
            Detail
          </button>
        </div>
      ) : order.status === "accepted" ? (
        <div className="mt-3.5 flex gap-2 border-t border-line-soft pt-3.5">
          <button
            type="button"
            onClick={() => onSelesai(order.id)}
            className={`${btnBase} flex-1 bg-success font-bold text-white hover:bg-[#156237]`}
          >
            <Check className="h-3.5 w-3.5" strokeWidth={2} />
            SELESAI
          </button>
          <button type="button" onClick={() => onDetail(order)} className={btnDetail}>
            <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
            Detail
          </button>
        </div>
      ) : (
        <div className="mt-3.5 flex justify-end border-t border-line-soft pt-3.5">
          <button type="button" onClick={() => onDetail(order)} className={btnDetail}>
            <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
            Detail
          </button>
        </div>
      )}
    </div>
  );
}
