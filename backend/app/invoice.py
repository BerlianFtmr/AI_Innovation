"""Invoice PDF (Nota Order) + QRIS pembayaran simulasi — FR-13 & FR-11.

- PDF nota dibuat otomatis saat admin menekan ACC (dipanggil routes.py).
- QRIS = gambar QR *simulasi* berisi payload placeholder per order
  (bukan QRIS riil, tanpa gateway — FR-11.1).
- File disimpan di `settings.invoice_dir` dan direferensikan pada dokumen
  order (field `invoice_pdf` & `payments.qris_ref` — FR-13.6).
"""

import os
from datetime import datetime

from app.config import settings


def _rupiah(n: int) -> str:
    return f"Rp{int(n):,}".replace(",", ".")


def _ensure_dir() -> None:
    os.makedirs(settings.invoice_dir, exist_ok=True)


def generate_qris_image(order_no: str, total: int) -> str:
    """Buat gambar QRIS simulasi (placeholder) untuk satu order. Return path file."""
    import qrcode

    _ensure_dir()
    payload = f"QRIS-SIMULASI|AI-UMKM|{order_no}|NOMINAL:{int(total)}"
    path = os.path.join(settings.invoice_dir, f"{order_no}-qris.png")
    qrcode.make(payload).save(path)
    return path


def generate_invoice(order_doc: dict) -> dict:
    """Buat NOTA ORDER (PDF) + gambar QRIS untuk satu order.

    Isi nota (FR-13.2): nomor nota, order ID, data pelanggan, daftar item
    (produk, warna, ukuran, jumlah, harga), total, deadline, estimasi
    selesai, dan identitas toko.

    Return: {"invoice_pdf", "qris_image", "nota_no"}
    """
    from reportlab.lib.pagesizes import A5
    from reportlab.lib.units import mm
    from reportlab.lib.utils import ImageReader
    from reportlab.pdfgen import canvas as pdf_canvas

    _ensure_dir()
    order_no = order_doc["order_no"]
    total = int(order_doc.get("total_amount", 0))

    qris_path = (order_doc.get("payments") or {}).get("qris_ref") or generate_qris_image(
        order_no, total
    )
    pdf_path = os.path.join(settings.invoice_dir, f"{order_no}.pdf")

    c = pdf_canvas.Canvas(pdf_path, pagesize=A5)
    width, height = A5
    left, top = 15 * mm, height - 15 * mm

    # Identitas toko (FR-13.2)
    c.setFont("Helvetica-Bold", 14)
    c.drawString(left, top, settings.shop_name)
    c.setFont("Helvetica", 9)
    if settings.shop_phone:
        c.drawString(left, top - 5 * mm, f"WA: {settings.shop_phone}")
    c.setFont("Helvetica-Bold", 11)
    c.drawRightString(width - left, top, "NOTA ORDER")

    y = top - 12 * mm
    c.setFont("Helvetica", 9)
    c.drawString(left, y, f"No. Nota : NOTA-{order_no}")
    c.drawString(left, y - 5 * mm, f"Order ID : {order_no}")
    y -= 12 * mm
    customer = order_doc.get("customer_name") or "-"
    c.drawString(left, y, f"Pelanggan: {customer} ({order_doc.get('customer_wa')})")
    y -= 5 * mm
    c.drawString(left, y, f"Tanggal  : {datetime.utcnow().strftime('%d %b %Y %H:%M')} UTC")
    y -= 8 * mm

    # Rincian item
    c.setFont("Helvetica-Bold", 9)
    c.drawString(left, y, "RINCIAN PESANAN")
    c.setFont("Helvetica", 8.5)
    y -= 6 * mm
    for it in order_doc.get("items", []):
        sizes = ", ".join(f"{k}:{v}" for k, v in (it.get("size_breakdown") or {}).items())
        c.drawString(
            left, y,
            f"- {it.get('product_name')} ({str(it.get('print_type')).upper()}, "
            f"{it.get('color_count')} warna)",
        )
        y -= 4.5 * mm
        c.drawString(
            left + 4 * mm, y,
            f"{sizes} | unit {_rupiah(it.get('unit_price', 0))} "
            f"| subtotal {_rupiah(it.get('line_total', 0))}",
        )
        y -= 5.5 * mm

    y -= 2 * mm
    c.setFont("Helvetica-Bold", 11)
    c.drawString(left, y, f"TOTAL: {_rupiah(total)}")
    y -= 7 * mm
    c.setFont("Helvetica", 9)
    if order_doc.get("target_deadline"):
        c.drawString(left, y, f"Deadline pelanggan : {order_doc['target_deadline']}")
        y -= 5 * mm
    if order_doc.get("estimated_finish"):
        c.drawString(left, y, f"Estimasi selesai   : {order_doc['estimated_finish']}")
        y -= 5 * mm

    # QRIS (simulasi) — gambar di kanan bawah
    c.setFont("Helvetica-Bold", 9)
    c.drawString(left, y - 2 * mm, "PEMBAYARAN QRIS (lunas - simulasi)")
    try:
        c.drawImage(
            ImageReader(qris_path), width - 42 * mm, y - 40 * mm, 40 * mm, 40 * mm
        )
    except Exception:  # noqa: BLE001 — QRIS gagal digambar jangan bikin nota gagal
        pass

    c.setFont("Helvetica-Oblique", 7.5)
    c.drawString(left, 12 * mm, "Terima kasih telah memesan - pesanan Anda segera kami proses.")
    c.save()

    return {"invoice_pdf": pdf_path, "qris_image": qris_path, "nota_no": f"NOTA-{order_no}"}
