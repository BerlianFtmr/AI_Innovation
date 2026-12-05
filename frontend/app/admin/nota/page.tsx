import { FileText } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";

export default function NotaPage() {
  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Nota / Invoice"
        subtitle="Nota Order gaya struk + QRIS lunas (digenerate otomatis saat ACC)"
      />

      <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-line-strong bg-surface p-16 text-center shadow-card">
        <div className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-maroon-soft">
          <FileText className="h-5 w-5 text-maroon" strokeWidth={1.75} />
        </div>
        <div>
          <p className="text-sm font-bold text-ink">Spek halaman ini belum tersedia</p>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-ink-muted">
            Nota PDF (Nota Order, gaya struk supermarket, berisi QRIS lunas tanpa DP)
            digenerate otomatis di frontend (pdf-lib) saat owner menekan ACC, lalu dikirim
            ke pelanggan via bot. Spek desain halaman ini akan ditambahkan setelah capture
            Figma dari Gemini tersedia.
          </p>
        </div>
      </div>
    </div>
  );
}
