"use client";

import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

const LABELS: Array<{ prefix: string; label: string }> = [
  { prefix: "/admin/pesanan-masuk", label: "Pesanan Masuk" },
  { prefix: "/admin/orderan", label: "Orderan" },
  { prefix: "/admin/produk", label: "Produk" },
  { prefix: "/admin/pelanggan", label: "Pelanggan" },
  { prefix: "/admin/nota", label: "Nota / Invoice" },
  { prefix: "/admin", label: "Dashboard" },
];

export default function TopbarPill({ onMenu }: { onMenu?: () => void }) {
  const pathname = usePathname();
  const current = LABELS.find((l) => pathname.startsWith(l.prefix))?.label ?? "Dashboard";

  return (
    <header className="flex h-[60px] items-center justify-between rounded-full border border-line bg-surface px-6 shadow-card">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Buka menu"
          className="flex h-9 w-9 items-center justify-center rounded-[10px] text-ink-secondary hover:bg-canvas lg:hidden"
        >
          <Menu className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </button>
        <p className="text-xs">
          <span className="text-ink-caption">Admin</span>
          <span className="mx-1.5 text-ink-caption">/</span>
          <span className="font-semibold text-ink">{current}</span>
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right leading-tight">
          <p className="text-[13px] font-semibold text-ink">Admin Elnoss</p>
          <p className="text-[11px] text-ink-muted">Owner</p>
        </div>
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-maroon-soft text-xs font-semibold text-maroon">
          AE
        </div>
      </div>
    </header>
  );
}
