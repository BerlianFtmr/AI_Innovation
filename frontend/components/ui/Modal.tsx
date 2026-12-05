"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/* Tumpukan modal aktif — Escape hanya menutup modal paling atas (modal bisa bertumpuk) */
const modalStack: object[] = [];

export default function Modal({
  open,
  title,
  onClose,
  children,
  footer,
  width = "max-w-md",
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Jika disediakan, dirender menetap di bawah modal (di luar area scroll) */
  footer?: React.ReactNode;
  width?: string;
}) {
  const self = useRef({});
  useEffect(() => {
    if (!open) return;
    modalStack.push(self.current);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && modalStack[modalStack.length - 1] === self.current) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      const i = modalStack.indexOf(self.current);
      if (i >= 0) modalStack.splice(i, 1);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        className={`relative flex max-h-[calc(100dvh-2rem)] w-full ${width} flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-float`}
        role="dialog"
        aria-modal="true"
      >
        {/* Header — tetap di atas */}
        <div className="flex shrink-0 items-center justify-between px-6 pt-6 pb-4">
          <h2 className="font-display text-xl leading-[1.25] tracking-[0.01em] text-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 items-center justify-center rounded-[10px] text-ink-secondary hover:bg-canvas"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        {/* Konten — bisa discroll, tidak melebihi layar */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">{children}</div>

        {/* Footer — menetap di bawah */}
        {footer && (
          <div className="shrink-0 border-t border-line-soft bg-surface px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
