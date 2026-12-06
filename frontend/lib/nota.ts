import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import type { Order } from "./types";
import { formatRupiah, formatTanggal } from "./format";

/**
 * Generator Nota Order (gaya struk) + QRIS simulasi — berjalan di browser (frontend),
 * cepat & sinkron (keputusan tim). QRIS = lunas per pesanan, nominal = total, tanpa DP.
 *
 * Tinggi halaman PDF dihitung dari konten (satu susunan layout untuk menghitung
 * & menggambar) — tidak ada ruang putih kosong di bawah, ukuran PDF persis
 * mengikuti isi nota seperti yang tampil di web.
 */

const TOKO = {
  nama: "SABLONKU PRINTING STUDIO",
  alamat1: "Jl. Contoh No. 123, Kota Yogyakarta,",
  alamat2: "DI Yogyakarta 55111",
  telp: "Telp: 0812-0000-0000",
};

const W = 260; // lebar struk (pt) ≈ 9,2 cm
const M = 14; // margin atas/bawah/kiri/kanan
const LINE_GAP = 4;

type TextOp = {
  kind: "text";
  s: string;
  size?: number;
  bold?: boolean;
  center?: boolean;
  maroon?: boolean;
};
type Op = TextOp | { kind: "gap"; h: number } | { kind: "divider" } | { kind: "qr" };

/** Susunan konten nota — satu sumber untuk menghitung tinggi & merender */
function notaOps(order: Order): Op[] {
  const ops: Op[] = [];
  const text = (s: string, o: Omit<TextOp, "kind" | "s"> = {}) =>
    ops.push({ kind: "text", s, ...o });
  const gap = (h: number) => ops.push({ kind: "gap", h });
  const divider = () => ops.push({ kind: "divider" });

  // Header toko
  text(TOKO.nama, { size: 11, bold: true, center: true, maroon: true });
  text(TOKO.alamat1, { center: true });
  text(TOKO.alamat2, { center: true });
  text(TOKO.telp, { center: true });
  divider();

  text("NOTA ORDER", { size: 12, bold: true, center: true });
  gap(2);
  text(order.id, { size: 10, bold: true, center: true });
  gap(2);
  text(`Tanggal  : ${formatTanggal(order.enteredAt)}`);
  text(`Pelanggan: ${order.customerName}`);
  text(`Telepon  : ${order.customerPhone}`);
  divider();

  text("RINCIAN ITEM", { bold: true });
  gap(1);
  for (const it of order.items) {
    text(`${it.qty}x ${it.product}`, { bold: true });
    text(`   ${it.color} / ${it.size}${it.hasDesign ? "" : " - tanpa desain"}`);
  }
  divider();

  const totalQty = order.items.reduce((s, it) => s + it.qty, 0);
  text(`Subtotal (${totalQty} pcs)`, { bold: true });
  text(formatRupiah(order.subtotal), { size: 10, bold: true });
  gap(4);
  text("TOTAL (LUNAS, TANPA DP)", { size: 10, bold: true });
  text(formatRupiah(order.subtotal), { size: 12, bold: true, maroon: true });
  divider();

  text("Pembayaran : QRIS - LUNAS (simulasi)");
  text(`Deadline   : ${formatTanggal(order.deadline)}`);
  text(`Estimasi   : ${order.estimate ? formatTanggal(order.estimate) : "-"}`);
  gap(8);

  // QRIS
  ops.push({ kind: "qr" });
  text("Scan untuk pembayaran (simulasi)", { center: true });
  divider();

  text("Terima kasih sudah memesan!", { center: true, bold: true });
  text("Sablonku Printing Studio", { center: true, maroon: true });

  return ops;
}

const opHeight = (op: Op): number => {
  switch (op.kind) {
    case "text":
      return (op.size ?? 8) + LINE_GAP;
    case "gap":
      return op.h;
    case "divider":
      return 10;
    case "qr":
      return 130; // gambar 120 + jarak 10
  }
};

export function qrisPayload(order: Order): string {
  return `QRIS-SIMULASI|SABLONKU|${order.id}|NOMINAL:${order.subtotal}|LUNAS-TANPA-DP`;
}

/** QRIS per order (simulasi) sebagai data URL PNG */
export function qrDataUrl(order: Order): Promise<string> {
  return QRCode.toDataURL(qrisPayload(order), { margin: 1, width: 240 });
}

/** Nota PDF gaya struk (font Courier + QRIS di bawah). Tinggi halaman = tinggi konten. */
export async function buildNotaPdf(order: Order): Promise<Uint8Array> {
  const ops = notaOps(order);
  const contentH = ops.reduce((sum, op) => sum + opHeight(op), 0);
  const H = Math.ceil(M + contentH + M);

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([W, H]);
  const font = await pdf.embedFont(StandardFonts.Courier);
  const bold = await pdf.embedFont(StandardFonts.CourierBold);
  const maroon = rgb(0.5, 0, 0);

  let y = H - M;
  for (const op of ops) {
    if (op.kind === "text") {
      const size = op.size ?? 8;
      const f = op.bold ? bold : font;
      const w = f.widthOfTextAtSize(op.s, size);
      page.drawText(op.s, {
        x: op.center ? (W - w) / 2 : M,
        y,
        size,
        font: f,
        color: op.maroon ? maroon : rgb(0, 0, 0),
      });
      y -= size + LINE_GAP;
    } else if (op.kind === "gap") {
      y -= op.h;
    } else if (op.kind === "divider") {
      page.drawLine({
        start: { x: M, y: y + 4 },
        end: { x: W - M, y: y + 4 },
        thickness: 0.6,
        color: rgb(0.75, 0.75, 0.75),
      });
      y -= 10;
    } else {
      const qr = await qrDataUrl(order);
      const png = await pdf.embedPng(qr);
      page.drawImage(png, { x: (W - 120) / 2, y: y - 120, width: 120, height: 120 });
      y -= 130;
    }
  }

  return pdf.save();
}

/** Generate + unduh nota PDF */
export async function downloadNotaPdf(order: Order): Promise<void> {
  const bytes = await buildNotaPdf(order);
  const blob = new Blob([bytes as unknown as BlobPart], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `NOTA-${order.id}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}
