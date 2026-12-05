"use client";

import { useMemo, useRef, useState } from "react";
import { ImagePlus, Pencil, Plus, Search, Trash2, Upload, X } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import { PRODUCTS } from "@/lib/mock/data";
import type { Product, ProductCategory } from "@/lib/types";
import { formatRupiah } from "@/lib/format";
import { productImageFor } from "@/lib/products";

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
  image: null as string | null,
};

export default function ProdukPage() {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [tab, setTab] = useState<Tab>("Semua");
  const [query, setQuery] = useState("");
  const [showInactive, setShowInactive] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fileName, setFileName] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
    setFileName(null);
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
      image: p.image ?? null,
    });
    setFileName(null);
    setFormOpen(true);
  };

  /** Baca file gambar terpilih sebagai data URL (upload backend menyusul) */
  const onPickFile = (file: File | undefined) => {
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, image: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  /** ID baru = suffix numerik tertinggi + 1 (aman dari duplikat setelah hapus produk) */
  const nextId = () => {
    const max = products.reduce((m, p) => {
      const n = Number(p.id.replace(/^PRD-/, ""));
      return Number.isFinite(n) && n > m ? n : m;
    }, 0);
    return `PRD-${String(max + 1).padStart(3, "0")}`;
  };

  const save = () => {
    const data: Product = {
      id: editing?.id ?? nextId(),
      name: form.name.trim() || "Produk Baru",
      category: form.category,
      description: form.description.trim(),
      colors: form.colors.split(",").map((s) => s.trim()).filter(Boolean),
      sizes: form.sizes.split(",").map((s) => s.trim()).filter(Boolean),
      pricePerUnit: Number(form.pricePerUnit) || 0,
      printCostPerUnit: Number(form.printCostPerUnit) || 0,
      dailyCapacity: Number(form.dailyCapacity) || 0,
      active: form.active,
      image: form.image ?? undefined,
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
        subtitle="Katalog sablon Sablonku"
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
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.image ?? productImageFor(p.name) ?? "/products/kaos.svg"}
                alt={p.name}
                className="h-full w-full object-cover"
              />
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
        {filtered.length === 0 && (
          <p className="col-span-full rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center text-xs text-ink-muted">
            Tidak ada produk yang cocok dengan filter.
          </p>
        )}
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
          <div className="col-span-2">
            <label className={labelCls}>Gambar produk</label>
            <div className="flex items-center gap-3 rounded-[10px] border border-dashed border-line-strong bg-surface-warm p-2.5">
              {form.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={form.image}
                  alt="Preview gambar produk"
                  className="h-12 w-12 shrink-0 rounded-lg border border-line object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-line bg-surface">
                  <ImagePlus className="h-4 w-4 text-maroon-muted" strokeWidth={1.75} />
                </div>
              )}
              <p className="min-w-0 flex-1 truncate text-[11px] text-ink-secondary">
                {fileName ?? (form.image ? "Gambar tersimpan" : "Belum ada file dipilih (PNG/JPG)")}
              </p>
              {form.image && (
                <button
                  type="button"
                  aria-label="Hapus gambar"
                  onClick={() => {
                    setForm({ ...form, image: null });
                    setFileName(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-secondary hover:bg-canvas"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2} />
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[10px] border border-maroon bg-surface px-3 text-[11px] font-semibold text-maroon hover:bg-maroon-soft"
              >
                <Upload className="h-3 w-3" strokeWidth={2} />
                Pilih File
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onPickFile(e.target.files?.[0])}
              />
            </div>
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
