"use client";

import { useMemo, useState } from "react";
import { ImageOff, Pencil, Plus, Search, Trash2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import { PRODUCTS } from "@/lib/mock/data";
import type { Product, ProductCategory } from "@/lib/types";
import { formatRupiah } from "@/lib/format";

type Tab = "Semua" | ProductCategory;
const TABS: Tab[] = ["Semua", "Kaos", "Hoodie", "Aksesori"];

const EMPTY_FORM = {
  name: "",
  category: "Kaos" as ProductCategory,
  description: "",
  colors: "",
  sizes: "",
  pricePerUnit: 0,
  printCostPerUnit: 0,
  dailyCapacity: 0,
  active: true,
};

export default function ProdukPage() {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [tab, setTab] = useState<Tab>("Semua");
  const [query, setQuery] = useState("");
  const [showInactive, setShowInactive] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deleting, setDeleting] = useState<Product | null>(null);

  const filtered = useMemo(
    () =>
      products.filter((p) => {
        if (!showInactive && !p.active) return false;
        if (tab !== "Semua" && p.category !== tab) return false;
        const q = query.trim().toLowerCase();
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.colors.some((c) => c.toLowerCase().includes(q)) ||
          p.sizes.some((s) => s.toLowerCase().includes(q))
        );
      }),
    [products, tab, query, showInactive],
  );

  const openTambah = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      category: p.category,
      description: p.description,
      colors: p.colors.join(", "),
      sizes: p.sizes.join(", "),
      pricePerUnit: p.pricePerUnit,
      printCostPerUnit: p.printCostPerUnit,
      dailyCapacity: p.dailyCapacity,
      active: p.active,
    });
    setFormOpen(true);
  };

  const save = () => {
    const data: Product = {
      id: editing?.id ?? `PRD-${String(products.length + 1).padStart(3, "0")}`,
      name: form.name.trim() || "Produk Baru",
      category: form.category,
      description: form.description.trim(),
      colors: form.colors.split(",").map((s) => s.trim()).filter(Boolean),
      sizes: form.sizes.split(",").map((s) => s.trim()).filter(Boolean),
      pricePerUnit: Number(form.pricePerUnit) || 0,
      printCostPerUnit: Number(form.printCostPerUnit) || 0,
      dailyCapacity: Number(form.dailyCapacity) || 0,
      active: form.active,
    };
    setProducts((prev) =>
      editing ? prev.map((p) => (p.id === editing.id ? data : p)) : [...prev, data],
    );
    setFormOpen(false);
  };

  const confirmDelete = () => {
    if (!deleting) return;
    setProducts((prev) => prev.filter((p) => p.id !== deleting.id));
    setDeleting(null);
  };

  const inputCls =
    "w-full rounded-[10px] border border-line-strong bg-surface-warm px-3 py-2 text-xs text-ink outline-none focus:border-maroon";
  const labelCls = "mb-1 block text-[11px] font-medium text-ink-muted";

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Produk"
        subtitle="Katalog sablon Elnoss"
        right={
          <button
            type="button"
            onClick={openTambah}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-maroon px-[18px] text-xs font-semibold text-white hover:bg-maroon-dark"
          >
            <Plus className="h-[15px] w-[15px]" strokeWidth={2} />
            Tambah Produk
          </button>
        }
      />

      {/* Filter & pencarian */}
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card lg:flex-row lg:items-center lg:justify-between">
        <div className="flex h-[38px] w-full items-center gap-2 rounded-full border border-line-strong bg-surface-warm px-3.5 focus-within:border-maroon lg:w-[310px]">
          <Search className="h-3.5 w-3.5 shrink-0 text-ink-caption" strokeWidth={1.75} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, warna, atau ukuran..."
            className="w-full bg-transparent text-xs text-ink outline-none placeholder:text-ink-caption"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {TABS.map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`inline-flex h-8 items-center rounded-full px-3.5 text-[11px] transition-colors ${
                  active
                    ? "bg-maroon font-semibold text-white"
                    : "bg-surface-muted font-medium text-ink-soft hover:bg-canvas"
                }`}
              >
                {t}
              </button>
            );
          })}
          <label className="ml-2 flex cursor-pointer items-center gap-2 text-xs font-medium text-ink-strong">
            <button
              type="button"
              role="switch"
              aria-checked={showInactive}
              onClick={() => setShowInactive((v) => !v)}
              className={`relative h-4 w-7 rounded-full transition-colors ${
                showInactive ? "bg-maroon" : "bg-surface-muted border border-line-strong"
              }`}
            >
              <span
                className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${
                  showInactive ? "left-3.5" : "left-0.5"
                }`}
              />
            </button>
            Termasuk nonaktif
          </label>
        </div>
      </div>

      {/* Grid produk — 3 kolom */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((p) => (
          <div
            key={p.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card"
          >
            {/* Header gambar */}
            <div className="relative flex h-[210px] items-center justify-center bg-[#EAE6DF]">
              <ImageOff className="h-8 w-8 text-maroon-muted/40" strokeWidth={1.5} />
              <span
                className={`absolute right-3 top-3 inline-flex h-[22px] items-center rounded-full px-2.5 text-[10px] font-bold shadow-float ${
                  p.active ? "bg-surface text-maroon" : "bg-surface-muted text-ink-secondary"
                }`}
              >
                {p.active ? "Aktif" : "Nonaktif"}
              </span>
            </div>

            {/* Body */}
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[15px] font-bold text-ink">{p.name}</h3>
                <span className="inline-flex h-[22px] items-center rounded-full bg-maroon-soft px-2.5 text-[10px] font-semibold text-maroon-muted">
                  {p.category}
                </span>
              </div>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                {p.description}
              </p>

              <div className="my-3.5 border-t border-line-soft" />

              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[10px] text-ink-muted">Warna</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-ink">
                    {p.colors.join(", ") || "-"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-ink-muted">Ukuran</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-ink">
                    {p.sizes.join(", ") || "-"}
                  </p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] text-ink-muted">Harga satuan</p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-ink">
                    {formatRupiah(p.pricePerUnit)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-ink-muted">Biaya sablon / pcs</p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-ink">
                    {formatRupiah(p.printCostPerUnit)}
                  </p>
                </div>
              </div>

              <div className="mt-3.5 flex items-center justify-between rounded-[10px] bg-surface-muted px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-ink-muted">Kapasitas harian</p>
                <p className="font-mono text-xs font-bold text-ink">
                  {p.dailyCapacity} <span className="text-[11px]">pcs</span>
                </p>
              </div>

              <div className="my-3.5 border-t border-line-soft" />

              <div className="mt-auto flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-line-strong bg-button-warm px-3.5 text-[11px] font-semibold text-ink hover:bg-maroon-soft"
                >
                  <Pencil className="h-3 w-3" strokeWidth={1.75} />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleting(p)}
                  className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-danger hover:opacity-70"
                >
                  <Trash2 className="h-3 w-3" strokeWidth={1.75} />
                  Hapus
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal tambah/edit produk */}
      <Modal
        open={formOpen}
        title={editing ? "Edit Produk" : "Tambah Produk"}
        onClose={() => setFormOpen(false)}
        width="max-w-lg"
      >
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className={labelCls}>Nama produk</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputCls}
              placeholder="Kaos Cotton Combed 30s"
            />
          </div>
          <div>
            <label className={labelCls}>Kategori</label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value as ProductCategory })
              }
              className={inputCls}
            >
              {TABS.filter((t): t is ProductCategory => t !== "Semua").map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end pb-1">
            <label className="flex cursor-pointer items-center gap-2 text-xs text-ink">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="h-4 w-4 accent-[#800000]"
              />
              Produk aktif
            </label>
          </div>
          <div className="col-span-2">
            <label className={labelCls}>Deskripsi</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Warna (pisah koma)</label>
            <input
              value={form.colors}
              onChange={(e) => setForm({ ...form, colors: e.target.value })}
              className={inputCls}
              placeholder="Hitam, Putih"
            />
          </div>
          <div>
            <label className={labelCls}>Ukuran (pisah koma)</label>
            <input
              value={form.sizes}
              onChange={(e) => setForm({ ...form, sizes: e.target.value })}
              className={inputCls}
              placeholder="S, M, L, XL"
            />
          </div>
          <div>
            <label className={labelCls}>Harga satuan (Rp)</label>
            <input
              type="number"
              value={form.pricePerUnit}
              onChange={(e) => setForm({ ...form, pricePerUnit: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Biaya sablon / pcs (Rp)</label>
            <input
              type="number"
              value={form.printCostPerUnit}
              onChange={(e) =>
                setForm({ ...form, printCostPerUnit: Number(e.target.value) })
              }
              className={inputCls}
            />
          </div>
          <div className="col-span-2">
            <label className={labelCls}>Kapasitas harian (pcs)</label>
            <input
              type="number"
              value={form.dailyCapacity}
              onChange={(e) => setForm({ ...form, dailyCapacity: Number(e.target.value) })}
              className={inputCls}
            />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setFormOpen(false)}
            className="h-[38px] rounded-[10px] border border-line-strong bg-surface px-4 text-xs font-semibold text-ink-secondary hover:bg-canvas"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={save}
            className="h-[38px] rounded-[10px] bg-maroon px-4 text-xs font-semibold text-white hover:bg-maroon-dark"
          >
            {editing ? "Simpan Perubahan" : "Tambah Produk"}
          </button>
        </div>
      </Modal>

      {/* Dialog konfirmasi hapus */}
      <Modal
        open={deleting !== null}
        title="Hapus Produk"
        onClose={() => setDeleting(null)}
      >
        <p className="text-xs leading-relaxed text-ink-muted">
          Yakin hapus <span className="font-semibold text-ink">{deleting?.name}</span> dari
          katalog? Tindakan ini tidak bisa dibatalkan.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setDeleting(null)}
            className="h-[38px] rounded-[10px] border border-line-strong bg-surface px-4 text-xs font-semibold text-ink-secondary hover:bg-canvas"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            className="h-[38px] rounded-[10px] bg-danger px-4 text-xs font-semibold text-white hover:bg-[#B91C1C]"
          >
            Hapus
          </button>
        </div>
      </Modal>
    </div>
  );
}
