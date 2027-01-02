import { useMemo, useState } from "react";
import { Download, Plus, Search, SlidersHorizontal } from "lucide-react";
import { useProducts } from "../api/erpQueries";
import { PRODUCTS } from "../data/mockData";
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
  const productsQuery = useProducts({ category, brand, search });
  const sourceProducts = productsQuery.data ?? PRODUCTS;

  const brands = useMemo(
    () => ["All", ...Array.from(new Set(sourceProducts.map((p) => p.brand)))],
    [sourceProducts],
  );

  const filtered = useMemo(() => {
    if (productsQuery.data) return productsQuery.data;
    return PRODUCTS.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (brand !== "All" && p.brand !== brand) return false;
      if (
        search &&
        !`${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [productsQuery.data, category, brand, search]);

  const totalValue = sourceProducts.reduce((sum, p) => sum + p.stock * p.purchasePrice, 0);
  const lowCount = sourceProducts.filter((p) => p.stock > 0 && p.stock <= p.minStock).length;
  const outCount = sourceProducts.filter((p) => p.stock === 0).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Product &amp; Inventory Catalogue
          </h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Real-time stock derived from posted movements · Flexible units &amp; conversions enabled
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E4E7EC] bg-white px-4 py-2 text-xs font-semibold text-[#182230] hover:bg-[#EFF1F4]">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#128A59]">
            <Plus className="h-3.5 w-3.5" /> Add Product
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Total Products" value={String(sourceProducts.length)} sub="Active solar SKUs" />
        <Kpi
          label="Total Stock Value (Cost)"
          value={formatPKR(totalValue)}
          sub="Weighted avg purchase price"
        />
        <Kpi
          label="Low Stock Alerts"
          value={String(lowCount)}
          sub="Below reorder threshold"
          accent="text-[#F59E0B]"
        />
        <Kpi
          label="Out of Stock"
          value={String(outCount)}
          sub="Zero available qty"
          accent="text-[#16A36A]"
        />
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
        <table className="w-full min-w-[920px] text-left text-sm">
          <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase tracking-wider text-[#5F687C]">
            <tr>
              <th className="whitespace-nowrap px-4 py-3">Product Name</th>
              <th className="whitespace-nowrap px-4 py-3">SKU</th>
              <th className="whitespace-nowrap px-4 py-3">Category</th>
              <th className="whitespace-nowrap px-4 py-3">Unit</th>
              <th className="whitespace-nowrap px-4 py-3 text-right">Available</th>
              <th className="whitespace-nowrap px-4 py-3 text-right">Purchase</th>
              <th className="whitespace-nowrap px-4 py-3 text-right">Fixed Price</th>
              <th className="whitespace-nowrap px-4 py-3 text-right">Stock Value</th>
              <th className="whitespace-nowrap px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {filtered.map((p) => {
              const isLow = p.stock <= p.minStock;
              return (
                <tr key={p.id} className="hover:bg-[#F5F7FA]/70">
                  <td className="whitespace-nowrap px-4 py-3">
                    <p className="font-semibold text-[#182230]">{p.name}</p>
                    <p className="text-xs text-[#5F687C]">{p.subtitle}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-[#14243A]">
                    {p.sku}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-[#5F687C]">
                    {p.category}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-[#5F687C]">
                    <span className="font-medium text-[#182230]">{p.unit}</span>
                    {p.conversionNote && (
                      <span className="block text-[10px] text-[#8E9194]">{p.conversionNote}</span>
                    )}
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
                        isLow
                          ? "bg-[#FFEEDB] text-[#402D0C]"
                          : "bg-[#C0FFD7] text-[#003921]"
                      }`}
                    >
                      {isLow ? "Low Stock" : "In Stock"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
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
      <p className={`mt-2 font-mono text-xl font-bold tabular ${accent || "text-[#14243A]"}`}>
        {value}
      </p>
      <p className="mt-1 text-[11px] text-[#5F687C]">{sub}</p>
    </div>
  );
}
