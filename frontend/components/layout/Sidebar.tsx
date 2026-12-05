"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Heart,
  Inbox,
  LayoutDashboard,
  Package,
  Shirt,
  Users,
  type LucideIcon,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

const NAV: NavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/pesanan-masuk", label: "Pesanan Masuk", icon: Inbox },
  { href: "/admin/orderan", label: "Orderan", icon: Package },
  { href: "/admin/produk", label: "Produk", icon: Shirt },
  { href: "/admin/pelanggan", label: "Pelanggan", icon: Users },
];

export default function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  const isActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  return (
    <div className="flex h-full flex-col justify-between border-r border-line bg-surface px-4 py-6">
      {/* Isi atas */}
      <div>
        {/* Brand header */}
        <div className="flex items-center gap-3 px-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-maroon">
            <Shirt className="h-5 w-5 text-white" strokeWidth={1.75} />
          </div>
          <div className="leading-tight">
            <p className="font-display text-xl leading-[1.1] tracking-[0.02em] text-maroon">
              UMKM
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
              Printing Studio
            </p>
          </div>
        </div>

        {/* Label menu */}
        <p className="mt-6 px-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-caption">
          Menu Utama
        </p>

        {/* Navigasi */}
        <nav className="mt-2 flex flex-col gap-1">
          {NAV.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`flex h-[42px] items-center gap-3 rounded-[10px] px-3.5 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-maroon/30 ${
                  active
                    ? "bg-maroon font-semibold text-white"
                    : "font-medium text-ink-secondary hover:bg-canvas hover:text-ink"
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] ${active ? "text-white" : "text-ink-muted"}`}
                  strokeWidth={1.75}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Isi bawah */}
      <div>
        <div className="rounded-[14px] bg-canvas p-4">
          <div className="flex items-center justify-between">
            <Heart className="h-4 w-4 text-maroon-muted" strokeWidth={1.75} />
            <ArrowUpRight className="h-3.5 w-3.5 text-maroon-muted" strokeWidth={2} />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
            Dibuat dengan sepenuh hati.
          </p>
        </div>
        <p className="mt-4 text-center text-[11px] text-ink-caption">
          © 2024 Elnoss Printing Studio
        </p>
      </div>
    </div>
  );
}
