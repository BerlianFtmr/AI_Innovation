import type { OrderStatus, PaymentStatus } from "@/lib/types";

/* Badge status order — varian "solid" (halaman Orderan) & "soft" (Dashboard) */

const SOLID: Record<OrderStatus, { label: string; cls: string }> = {
  new: { label: "Baru", cls: "bg-maroon text-white" },
  pending: { label: "Pending", cls: "bg-pending-bg text-pending-fg" },
  accepted: { label: "Disetujui", cls: "bg-approved text-white" },
  rejected: { label: "Ditolak", cls: "bg-rejected-bg text-rejected-fg" },
  done: { label: "Selesai", cls: "bg-done text-white" },
};

const SOFT: Record<OrderStatus, { label: string; cls: string }> = {
  new: { label: "Baru", cls: "bg-maroon-soft text-maroon" },
  pending: { label: "Pending", cls: "bg-warn-bg text-warn-fg" },
  accepted: { label: "Diterima", cls: "bg-maroon-soft text-maroon-muted" },
  rejected: { label: "Ditolak", cls: "bg-rejected-bg text-rejected-fg" },
  done: { label: "Selesai", cls: "bg-success-bg text-success-fg" },
};

export default function StatusBadge({
  status,
  variant = "solid",
}: {
  status: OrderStatus;
  variant?: "solid" | "soft";
}) {
  const s = (variant === "solid" ? SOLID : SOFT)[status];
  return (
    <span
      className={`inline-flex h-[22px] items-center gap-[5px] rounded-full px-[10px] text-[10px] font-bold uppercase leading-none tracking-[0.05em] ${s.cls}`}
    >
      <span className="h-[5px] w-[5px] rounded-full bg-current" />
      {s.label}
    </span>
  );
}

/* Badge status pembayaran (sub-badge di kartu DISETUJUI) */

const PAYMENT: Record<PaymentStatus, { label: string; cls: string }> = {
  unconfirmed: { label: "Menunggu konfirmasi", cls: "bg-paywait-bg text-paywait-fg" },
  confirmed: { label: "Pembayaran dikonfirmasi", cls: "bg-success-bg text-success-fg" },
};

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const s = PAYMENT[status];
  return (
    <span
      className={`inline-flex h-[22px] items-center rounded-full px-[10px] text-[10px] font-semibold leading-none ${s.cls}`}
    >
      {s.label}
    </span>
  );
}
