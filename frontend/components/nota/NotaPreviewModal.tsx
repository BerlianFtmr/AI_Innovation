"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import Modal from "@/components/ui/Modal";
import type { Order } from "@/lib/types";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { downloadNotaPdf, qrDataUrl } from "@/lib/nota";

/**
 * Preview Nota Order (gaya struk) + QRIS lunas.
 * Dipakai di halaman Orderan (kartu DISETUJUI / modal detail) — akses nota cukup via modal.
 */
export default function NotaPreviewModal({
  order,
  onClose,
}: {
  order: Order | null;
  onClose: () => void;
}) {
  const [qr, setQr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    if (order) qrDataUrl(order).then((d) => live && setQr(d));
    return () => {
      live = false;
    };
  }, [order]);

  if (!order) return null;
  const totalQty = order.items.reduce((s, it) => s + it.qty, 0);

  const download = async () => {
    setBusy(true);
    try {
      await downloadNotaPdf(order);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      title={`Nota ${order.id}`}
      onClose={onClose}
      width="max-w-sm"
      footer={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-[38px] rounded-[10px] border border-line-strong bg-surface px-4 text-xs font-semibold text-ink-secondary hover:bg-canvas"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={download}
            disabled={busy}
            className="inline-flex h-[38px] items-center gap-1.5 rounded-[10px] bg-maroon px-4 text-xs font-semibold text-white hover:bg-maroon-dark disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={2} />
            {busy ? "Menyiapkan..." : "Unduh Nota (PDF)"}
          </button>
        </div>
      }
    >
      {/* Struk */}
      <div className="rounded-lg border border-line bg-white p-4 font-mono text-[10px] leading-relaxed text-ink">
        <p className="text-center text-[11px] font-bold tracking-wide text-maroon">
          SABLONKU PRINTING STUDIO
        </p>
        <p className="mt-0.5 text-center text-[8.5px] leading-snug text-ink-muted">
          Jl. Contoh No. 123, Kota Yogyakarta, DI Yogyakarta 55111 · Telp: 0812-0000-0000
        </p>

        <p className="my-2 border-t border-dashed border-line-strong" />

        <p className="text-center text-[11px] font-bold">NOTA ORDER</p>
        <p className="text-center text-[11px] font-bold text-maroon">{order.id}</p>

        <div className="mt-2 flex flex-col gap-0.5">
          <p>
            <span className="text-ink-muted">Tanggal  :</span> {formatTanggal(order.enteredAt)}
          </p>
          <p>
            <span className="text-ink-muted">Pelanggan:</span> {order.customerName}
          </p>
          <p>
            <span className="text-ink-muted">Telepon  :</span> {order.customerPhone}
          </p>
        </div>

        <p className="my-2 border-t border-dashed border-line-strong" />

        <p className="font-bold">RINCIAN ITEM</p>
        {order.items.map((it, i) => (
          <div key={i} className="mt-0.5">
            <p className="font-bold">
              {it.qty}x {it.product}
            </p>
            <p className="text-ink-muted">
              {it.color} / {it.size}
              {it.hasDesign ? "" : " — tanpa desain"}
            </p>
          </div>
        ))}

        <p className="my-2 border-t border-dashed border-line-strong" />

        <div className="flex justify-between">
          <span className="font-bold">Subtotal ({totalQty} pcs)</span>
          <span className="font-bold">{formatRupiah(order.subtotal)}</span>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <span className="text-[11px] font-bold">TOTAL (LUNAS)</span>
          <span className="text-[13px] font-bold text-maroon">
            {formatRupiah(order.subtotal)}
          </span>
        </div>

        <p className="my-2 border-t border-dashed border-line-strong" />

        <p>
          <span className="text-ink-muted">Pembayaran:</span> QRIS — LUNAS (simulasi, tanpa DP)
        </p>
        <p>
          <span className="text-ink-muted">Deadline  :</span> {formatTanggal(order.deadline)}
        </p>
        <p>
          <span className="text-ink-muted">Estimasi  :</span>{" "}
          {order.estimate ? formatTanggal(order.estimate) : "-"}
        </p>

        {/* QRIS */}
        {qr && (
          <div className="mt-3 flex flex-col items-center gap-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qr}
              alt={`QRIS ${order.id}`}
              className="h-28 w-28 rounded border border-line"
            />
            <p className="text-center text-[8.5px] text-ink-muted">
              Scan untuk pembayaran (simulasi)
            </p>
          </div>
        )}

        <p className="my-2 border-t border-dashed border-line-strong" />
        <p className="text-center font-bold">Terima kasih sudah memesan!</p>
        <p className="text-center text-maroon">Sablonku Printing Studio</p>
      </div>
    </Modal>
  );
}
