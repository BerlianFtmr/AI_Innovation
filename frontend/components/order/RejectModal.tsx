"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import type { Order } from "@/lib/types";

/**
 * Modal input alasan penolakan — dipakai bersama halaman
 * Pesanan Masuk & Orderan (keputusan: REJECT wajib lewat modal alasan).
 * Pasang `key={order.id}` di pemakaian agar state reason ter-reset per order.
 */
export default function RejectModal({
  order,
  onClose,
  onConfirm,
}: {
  order: Order | null;
  onClose: () => void;
  onConfirm: (order: Order, reason: string) => void;
}) {
  const [reason, setReason] = useState("");

  return (
    <Modal open={order !== null} title={`Tolak ${order?.id ?? ""}`} onClose={onClose}>
      <p className="text-xs text-ink-muted">
        Alasan akan dikirim otomatis oleh bot ke {order?.customerName} beserta tawaran revisi
        pesanan.
      </p>
      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        rows={4}
        placeholder="Contoh: Jumlah di bawah minimum order (12 pcs)."
        className="mt-3 w-full rounded-[10px] border border-line-strong bg-surface-warm p-3 text-xs text-ink outline-none focus:border-maroon"
      />
      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="h-[38px] rounded-[10px] border border-line-strong bg-surface px-4 text-xs font-semibold text-ink-secondary hover:bg-canvas"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={() => {
            if (!order || !reason.trim()) return;
            onConfirm(order, reason.trim());
            onClose();
          }}
          disabled={!reason.trim()}
          className="h-[38px] rounded-[10px] bg-danger px-4 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Tolak Pesanan
        </button>
      </div>
    </Modal>
  );
}
