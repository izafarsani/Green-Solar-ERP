import { useMemo, useState, type FormEvent } from "react";
import { Download, Plus, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import {
  useAdjustStock,
  useCreateProduct,
  useDeleteProduct,
  useProducts,
  type ApiProduct,
} from "../api/erpQueries";
import Modal from "../components/Modal";
import { downloadCsv } from "../utils/exportCsv";
import { formatPKR } from "../utils/format";

const CATEGORIES = [
  "All",
  "Solar Panels",
  "Inverters",
  "Batteries",
  "Mounting & Cables",
  "Protection & SPD",
] as const;

export default function InventoryPage() {
  const [category, setCategory] = useState<string>("All");
  const [brand, setBrand] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [adjustItem, setAdjustItem] = useState<ApiProduct | null>(null);
  const [adjustDelta, setAdjustDelta] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);

  const productsQuery = useProducts({ category, brand, search });
  const allProductsQuery = useProducts();
  const createProduct = useCreateProduct();
  const adjustStock = useAdjustStock();
  const deleteProduct = useDeleteProduct();

  const sourceProducts = allProductsQuery.data ?? [];
  const filtered = productsQuery.data ?? [];

  const brands = useMemo(
    () => ["All", ...Array.from(new Set(sourceProducts.map((p) => p.brand)))],
    [sourceProducts],
  );

  const totalValue = sourceProducts.reduce((sum, p) => sum + p.stock * p.purchasePrice, 0);
  const lowCount = sourceProducts.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
  const outCount = sourceProducts.filter((p) => p.stock === 0).length;

  const handleAddSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    const fd = new FormData(e.currentTarget);
    try {
      await createProduct.mutateAsync({
        sku: String(fd.get("sku") || "").trim(),
        name: String(fd.get("name") || "").trim(),
        subtitle: String(fd.get("subtitle") || "").trim() || undefined,
        category: String(fd.get("category") || "Solar Panels"),
        brand: String(fd.get("brand") || "").trim(),
        unit: String(fd.get("unit") || "pcs").trim(),
        conversionNote: String(fd.get("conversionNote") || "").trim() || undefined,
        stock: Number(fd.get("stock") || 0),
        minStock: Number(fd.get("minStock") || 5),
        purchasePrice: Number(fd.get("purchasePrice") || 0),
        salePrice: Number(fd.get("salePrice") || 0),
      });
      setShowAdd(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to create product");
    }
  };

  const handleAdjustSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!adjustItem || adjustDelta === 0) return;
    await adjustStock.mutateAsync({ id: adjustItem.id, delta: adjustDelta });
    setAdjustItem(null);
    setAdjustDelta(0);
  };

  const handleExport = () => {
    downloadCsv(
      "green-solar-inventory.csv",
      ["SKU", "Name", "Category", "Brand", "Unit", "Stock", "Min Stock", "Purchase Price", "Sale Price"],
      filtered.map((p) => [
        p.sku,
        p.name,
        p.category,
        p.brand,
        p.unit,
        p.stock,
        p.minStock,
        p.purchasePrice,
        p.salePrice,
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Product &amp; Inventory Catalogue
          </h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Real-time stock in PostgreSQL · Add, adjust, or export products
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            onClick={handleExport}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E4E7EC] bg-white px-4 py-2 text-xs font-semibold text-[#182230] hover:bg-[#EFF1F4]"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            onClick={() => {
              setFormError(null);
              setShowAdd(true);
            }}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#128A59]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Product
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Total Products" value={String(sourceProducts.length)} sub="Active solar SKUs" />
        <Kpi label="Total Stock Value (Cost)" value={formatPKR(totalValue)} sub="Weighted avg cost" />
        <Kpi label="Low Stock Alerts" value={String(lowCount)} sub="Below reorder level" accent="text-[#F59E0B]" />
        <Kpi label="Out of Stock" value={String(outCount)} sub="Zero available qty" accent="text-[#16A36A]" />
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-[10px] border border-[#E4E7EC] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? "bg-[#14243A] text-white"
                  : "bg-[#F5F7FA] text-[#5F687C] hover:bg-[#E4E7EC]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#8E9194]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU, product name, or brand..."
              className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#16A36A] focus:bg-white"
            />
          </div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-[#5F687C]" />
            <select
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="rounded-lg border border-[#E4E7EC] bg-white px-3 py-2 text-sm font-medium outline-none"
            >
              {brands.map((b) => (
                <option key={b} value={b}>
                  Brand: {b}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white">
        <table className="w-full min-w-[980px] text-left text-sm">
          <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase tracking-wider text-[#5F687C]">
            <tr>
              <th className="whitespace-nowrap px-4 py-3">Product Name</th>
              <th className="whitespace-nowrap px-4 py-3">SKU</th>
              <th className="whitespace-nowrap px-4 py-3">Category</th>
              <th className="whitespace-nowrap px-4 py-3 text-right">Available</th>
              <th className="whitespace-nowrap px-4 py-3 text-right">Purchase</th>
              <th className="whitespace-nowrap px-4 py-3 text-right">Fixed Price</th>
              <th className="whitespace-nowrap px-4 py-3 text-right">Stock Value</th>
              <th className="whitespace-nowrap px-4 py-3">Status</th>
              <th className="whitespace-nowrap px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {filtered.map((p) => {
              const isLow = p.stock <= p.minStock;
              return (
                <tr key={p.id} className="hover:bg-[#F5F7FA]/70">
                  <td className="whitespace-nowrap px-4 py-3">
                    <p className="font-semibold text-[#182230]">{p.name}</p>
                    <p className="text-xs text-[#5F687C]">{p.subtitle || p.brand}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#14243A]">
                    {p.sku}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-[#5F687C]">
                    {p.category}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-bold tabular">
                    {p.stock} {p.unit}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs text-[#5F687C] tabular">
                    {formatPKR(p.purchasePrice)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-semibold text-[#14243A] tabular">
                    {formatPKR(p.salePrice)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-semibold tabular">
                    {formatPKR(p.stock * p.purchasePrice)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        p.stock === 0
                          ? "bg-[#FFDAD6] text-[#93000A]"
                          : isLow
                            ? "bg-[#FFEEDB] text-[#402D0C]"
                            : "bg-[#C0FFD7] text-[#003921]"
                      }`}
                    >
                      {p.stock === 0 ? "Out of Stock" : isLow ? "Low Stock" : "In Stock"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          setAdjustItem(p);
                          setAdjustDelta(0);
                        }}
                        className="rounded-md border border-[#E4E7EC] px-2.5 py-1 text-[11px] font-semibold text-[#14243A] hover:bg-[#EFF1F4]"
                      >
                        Adjust
                      </button>
                      <button
                        onClick={() => deleteProduct.mutate(p.id)}
                        title="Archive product"
                        className="rounded-md p-1.5 text-[#8E9194] hover:bg-[#FFDAD6] hover:text-[#DC3545]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {!productsQuery.isLoading && filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-sm text-[#5F687C]">
                  No products found. Click <strong>Add Product</strong> to create your first SKU.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add Product Modal */}
      {showAdd && (
        <Modal title="Add New Product" onClose={() => setShowAdd(false)}>
          <form onSubmit={handleAddSubmit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="SKU *" name="sku" placeholder="SP-JIN-580" required />
              <Field label="Brand *" name="brand" placeholder="Jinko Solar" required />
            </div>
            <Field label="Product Name *" name="name" placeholder="Jinko Tiger Neo 580W" required />
            <Field label="Subtitle" name="subtitle" placeholder="N-Type Bifacial · Tier-1" />
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs">
                <span className="mb-1 block font-semibold text-[#5F687C]">Category *</span>
                <select name="category" className={inputCls} defaultValue="Solar Panels">
                  {CATEGORIES.filter((c) => c !== "All").map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <Field label="Unit *" name="unit" defaultValue="pcs" required />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Opening Stock *" name="stock" type="number" defaultValue="0" required />
              <Field label="Min Stock Alert *" name="minStock" type="number" defaultValue="5" required />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Purchase Price (PKR) *" name="purchasePrice" type="number" required />
              <Field label="Sale Price (PKR) *" name="salePrice" type="number" required />
            </div>
            <Field label="Conversion Note" name="conversionNote" placeholder="e.g. 1 Roll = 100 m" />
            {formError && (
              <p className="rounded-lg bg-[#FFDAD6] px-3 py-2 text-xs font-medium text-[#93000A]">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-full border border-[#E4E7EC] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createProduct.isPending}
                className="rounded-full bg-[#16A36A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#128A59] disabled:opacity-60"
              >
                {createProduct.isPending ? "Saving..." : "Save Product"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Adjust Stock Modal */}
      {adjustItem && (
        <Modal title={`Adjust Stock — ${adjustItem.name}`} onClose={() => setAdjustItem(null)}>
          <form onSubmit={handleAdjustSubmit} className="space-y-4">
            <p className="text-xs text-[#5F687C]">
              Current stock:{" "}
              <strong className="font-mono text-[#14243A]">
                {adjustItem.stock} {adjustItem.unit}
              </strong>
            </p>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">
                Adjustment Delta (use negative to subtract)
              </span>
              <input
                type="number"
                required
                value={adjustDelta}
                onChange={(e) => setAdjustDelta(Number(e.target.value) || 0)}
                className={`${inputCls} font-mono`}
              />
            </label>
            <p className="text-xs text-[#5F687C]">
              New stock will be:{" "}
              <strong className="font-mono text-[#16A36A]">
                {Math.max(0, adjustItem.stock + adjustDelta)} {adjustItem.unit}
              </strong>
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdjustItem(null)}
                className="rounded-full border border-[#E4E7EC] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={adjustStock.isPending || adjustDelta === 0}
                className="rounded-full bg-[#16A36A] px-5 py-2 text-xs font-semibold text-white disabled:opacity-60"
              >
                {adjustStock.isPending ? "Updating..." : "Apply Adjustment"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm outline-none focus:border-[#16A36A] focus:bg-white";

function Field({
  label,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block text-xs">
      <span className="mb-1 block font-semibold text-[#5F687C]">{label}</span>
      <input {...props} className={inputCls} />
    </label>
  );
}

function Kpi({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub: string;
  accent?: string;
}) {
  return (
    <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-4">
      <p className="text-xs font-medium text-[#5F687C]">{label}</p>
      <p className={`mt-2 whitespace-nowrap font-mono text-xl font-bold tabular ${accent || "text-[#14243A]"}`}>
        {value}
      </p>
      <p className="mt-1 text-[11px] text-[#5F687C]">{sub}</p>
    </div>
  );
}
