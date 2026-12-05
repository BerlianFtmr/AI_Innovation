/** Peta nama produk → aset gambar lokal (SVG, self-contained untuk demo) */
const MAP: Array<[RegExp, string]> = [
  [/hoodie/i, "/products/hoodie.svg"],
  [/totebag|tote/i, "/products/totebag.svg"],
  [/apron/i, "/products/apron.svg"],
  [/kaos|shirt/i, "/products/kaos.svg"],
];

export function productImageFor(name: string): string | null {
  for (const [re, path] of MAP) {
    if (re.test(name)) return path;
  }
  return null;
}
