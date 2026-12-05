"""Pricing engine — menghitung harga dari katalog & aturan.

Prinsip: LLM **tidak** menghitung harga. Ia memanggil fungsi ini
(lalu me-format hasilnya). Ini mencegah hallucination harga.
"""

from typing import List

from app.models import PricingRule, Product, QuoteLineIn, QuoteLineOut, QuoteOut


def _applies(rule: PricingRule, product: Product, print_type: str = "") -> bool:
    """Apakah aturan berlaku untuk produk & jenis cetak ini?"""
    applies = rule.applies_to or {}
    cat = applies.get("category")
    if cat and product.category != cat:
        return False
    # Aturan cetak hanya berlaku untuk tipe cetak yang sesuai
    if rule.print_type and rule.print_type.lower() != print_type.lower():
        return False
    return True


def _effective_discount(qty: int, rules: List[PricingRule]) -> int:
    """Ambil diskon terbesar dari bracket yang terpenuhi."""
    best = 0
    for r in rules:
        if r.rule_type != "qty_discount" or not r.bracket:
            continue
        for b in r.bracket:
            if b.get("minQty", 10 ** 9) <= qty:
                best = max(best, int(b.get("discountPct", 0)))
    return best


def compute_line_quote(
    product: Product,
    product_id: str,
    line: QuoteLineIn,
    rules: List[PricingRule],
) -> QuoteLineOut:
    qty = sum(line.size_breakdown.values()) if line.size_breakdown else 1

    # Harga dasar + surcharge per piece
    spec = product.base_price_per_piece
    for r in rules:
        if not r.active or not _applies(r, product, line.print_type):
            continue
        if r.rule_type == "print_surcharge" and r.add_per_color:
            spec += r.add_per_color * line.color_count
        elif r.rule_type == "flat_addon" and r.flat_addon:
            spec += r.flat_addon

    disc = _effective_discount(qty, rules)
    unit = round(spec * (1 - disc / 100))
    line_total = unit * qty

    return QuoteLineOut(
        product_id=product_id,
        product_name=product.name,
        qty=qty,
        color_count=line.color_count,
        print_type=line.print_type,
        unit_price=unit,
        line_total=line_total,
        discount_pct=disc,
    )


def compute_quote(
    lines: List[QuoteLineIn],
    rules: List[PricingRule],
    product_lookup: dict,
    lead_days: int | None = None,
) -> QuoteOut:
    """
    product_lookup: {sku: Product} (nonaktif tidak dimuat).
    """
    quote_lines: List[QuoteLineOut] = []
    subtotal = 0
    setup_fee = 0

    for line in lines:
        product = product_lookup.get(line.product_id)
        if not product:
            raise ValueError(f"Produk tidak dikenal / nonaktif: {line.product_id}")
        ql = compute_line_quote(product, line.product_id, line, rules)
        quote_lines.append(ql)
        subtotal += ql.line_total

        # Setup fee (one-time per warna per order)
        for r in rules:
            if r.active and r.rule_type == "setup_fee" and r.per_color_one_time and _applies(r, product, line.print_type):
                setup_fee += r.per_color_one_time * line.color_count

    # Express fee (deadline lebih cepat dari lead time normal)
    express_fee = 0
    if lead_days is not None:
        for r in rules:
            if not r.active or r.rule_type != "express_fee":
                continue
            trigger = r.trigger or {}
            if lead_days < int(trigger.get("leadDaysLt", 10 ** 9)):
                express_fee = round(subtotal * (r.percent_fee or 0) / 100)
                break

    total = subtotal + setup_fee + express_fee

    return QuoteOut(
        lines=quote_lines,
        subtotal=subtotal,
        setup_fee=setup_fee,
        express_fee=express_fee,
        total=total,
    )
