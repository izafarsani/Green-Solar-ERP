import { useState } from "react";
import {
  Camera,
  CheckCircle2,
  Minus,
  Plus,
  Printer,
  Receipt,
  Search,
  Trash2,
  UserPlus,
} from "lucide-react";
import { INITIAL_CUSTOMERS, PRODUCTS } from "../data/mockData";
import type { RouteId } from "../types/erp";
import { formatPKR } from "../utils/format";

interface LineItem {
  productId: string;
  qty: number;
  lineDisc: number;
}

const PAYMENT_METHODS = ["Cash", "Bank / Raast", "Partial Payment", "Credit Sale"] as const;

export default function PosInvoicePage({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  const [items, setItems] = useState<LineItem[]>([
    { productId: "p1", qty: 10, lineDisc: 0 },
    { productId: "p3", qty: 1, lineDisc: 2000 },
  ]);
  const [customerId, setCustomerId] = useState(INITIAL_CUSTOMERS[0].id);
  const [discMode, setDiscMode] = useState<"PKR" | "%">("PKR");
  const [discValue, setDiscValue] = useState(0);
  const [method, setMethod] = useState<(typeof PAYMENT_METHODS)[number]>("Partial Payment");
  const [amountReceived, setAmountReceived] = useState(350000);
  const [search, setSearch] = useState("");
  const [finalized, setFinalized] = useState(false);

  const addProduct = (productId: string) => {
    setFinalized(false);
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) => (i.productId === productId ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { productId, qty: 1, lineDisc: 0 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, qty: Math.max(1, i.qty + delta) } : i)),
    );
  };

  const updateDisc = (productId: string, val: number) => {
    setItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, lineDisc: Math.max(0, val) } : i)),
    );
  };

  const removeItem = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const subtotal = items.reduce((sum, item) => {
    const p = PRODUCTS.find((pr) => pr.id === item.productId);
    if (!p) return sum;
    return sum + p.salePrice * item.qty - item.lineDisc;
  }, 0);

  const invoiceDiscount =
    discMode === "%" ? Math.round((subtotal * discValue) / 100) : discValue;
  const grandTotal = Math.max(0, subtotal - invoiceDiscount);
  const balanceDue = Math.max(0, grandTotal - amountReceived);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-mono text-2xl font-bold text-[#14243A]">
              INV-2026-0143 <span className="font-sans text-base font-medium text-[#5F687C]">(Draft)</span>
            </h1>
            <span className="rounded-full bg-[#EFF1F4] px-2.5 py-0.5 text-[11px] font-semibold text-[#5F687C]">
              Tax: Disabled (0%)
            </span>
          </div>
          <p className="mt-1 text-sm text-[#5F687C]">
            25 Dec 2026 · Stock deducted &amp; cost captured atomically on finalize
          </p>
        </div>
        <button
          onClick={() => onNavigate("daily-sales")}
          className="text-xs font-semibold text-[#16A36A] hover:underline"
        >
          ← Back to Daily Sales
        </button>
      </div>

      {finalized && (
        <div className="flex items-center gap-2.5 rounded-[10px] border border-[#16A36A]/30 bg-[#C0FFD7]/60 px-4 py-3 text-sm font-medium text-[#003921]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Invoice INV-2026-0143 posted! Stock deducted and customer ledger updated (preview mode).
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Search & Line Items */}
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <div className="space-y-3 rounded-[10px] border border-[#E4E7EC] bg-white p-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#8E9194]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="SKU, brand, model, or barcode..."
                  className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#16A36A] focus:bg-white"
                />
              </div>
              <button className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E7EC] bg-white px-3 py-2 text-xs font-semibold text-[#14243A] hover:bg-[#EFF1F4]">
                <Camera className="h-4 w-4" /> Scan
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#8E9194]">
                Quick Pick:
              </span>
              {[PRODUCTS[0], PRODUCTS[1], PRODUCTS[2], PRODUCTS[4]].map((p) => (
                <button
                  key={p.id}
                  onClick={() => addProduct(p.id)}
                  className="rounded-full border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-1 text-xs font-medium text-[#182230] hover:border-[#16A36A] hover:bg-[#ECFDF5] hover:text-[#005232]"
                >
                  + {p.name.split(" ").slice(0, 3).join(" ")}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase tracking-wider text-[#5F687C]">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3">Item / Stock</th>
                  <th className="whitespace-nowrap px-4 py-3 text-center">Qty</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Fixed Price</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Line Disc (PKR)</th>
                  <th className="whitespace-nowrap px-4 py-3 text-right">Total (PKR)</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {items.map((item) => {
                  const p = PRODUCTS.find((pr) => pr.id === item.productId);
                  if (!p) return null;
                  const remaining = p.stock - item.qty;
                  const lineTotal = p.salePrice * item.qty - item.lineDisc;
                  return (
                    <tr key={item.productId}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#182230]">{p.name}</p>
                        <p className="font-mono text-[11px] text-[#5F687C]">
                          {p.sku} · Avail: {p.stock} {p.unit} ·{" "}
                          <span className={remaining < 0 ? "text-[#DC3545]" : "text-[#16A36A]"}>
                            Rem: {remaining}
                          </span>
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="mx-auto flex w-fit items-center rounded-lg border border-[#E4E7EC]">
                          <button
                            onClick={() => updateQty(item.productId, -1)}
                            className="p-1.5 text-[#5F687C] hover:bg-[#EFF1F4]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-9 text-center font-mono text-xs font-bold tabular">
                            {item.qty}
                          </span>
                          <button
                            onClick={() => updateQty(item.productId, 1)}
                            className="p-1.5 text-[#5F687C] hover:bg-[#EFF1F4]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular">
                        {formatPKR(p.salePrice)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <input
                          type="number"
                          min={0}
                          value={item.lineDisc}
                          onChange={(e) => updateDisc(item.productId, Number(e.target.value) || 0)}
                          className="w-24 rounded-md border border-[#E4E7EC] px-2 py-1 text-right font-mono text-xs tabular outline-none focus:border-[#16A36A]"
                        />
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-bold text-[#14243A] tabular">
                        {formatPKR(lineTotal)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => removeItem(item.productId)}
                          className="rounded p-1.5 text-[#8E9194] hover:bg-[#FFDAD6] hover:text-[#DC3545]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#5F687C]">
                      No items added yet. Use Quick Pick above to add solar equipment.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Summary Panel */}
        <aside className="space-y-4">
          <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#5F687C]">Customer Account</label>
              <button
                onClick={() => onNavigate("add-customer")}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A36A] hover:underline"
              >
                <UserPlus className="h-3.5 w-3.5" /> New Customer
              </button>
            </div>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm font-medium outline-none focus:border-[#16A36A]"
            >
              {INITIAL_CUSTOMERS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.city})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-4 rounded-[10px] border border-[#E4E7EC] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#14243A]">Invoice Summary</h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5F687C]">Subtotal</span>
                <span className="font-mono font-semibold tabular">{formatPKR(subtotal)}</span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#5F687C]">Discount</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setDiscMode("PKR")}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      discMode === "PKR" ? "bg-[#14243A] text-white" : "bg-[#EFF1F4] text-[#5F687C]"
                    }`}
                  >
                    PKR
                  </button>
                  <button
                    onClick={() => setDiscMode("%")}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      discMode === "%" ? "bg-[#14243A] text-white" : "bg-[#EFF1F4] text-[#5F687C]"
                    }`}
                  >
                    %
                  </button>
                  <input
                    type="number"
                    min={0}
                    value={discValue}
                    onChange={(e) => setDiscValue(Number(e.target.value) || 0)}
                    className="w-20 rounded border border-[#E4E7EC] px-2 py-1 text-right font-mono text-xs tabular"
                  />
                </div>
              </div>

              <div className="flex justify-between text-xs text-[#5F687C]">
                <span>Tax (Disabled by default)</span>
                <span className="font-mono tabular">PKR 0</span>
              </div>

              <div className="flex justify-between border-t border-[#E4E7EC] pt-3">
                <span className="font-bold text-[#14243A]">Grand Total</span>
                <span className="font-mono text-xl font-bold text-[#14243A] tabular">
                  {formatPKR(grandTotal)}
                </span>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-[#5F687C]">Payment Method</p>
              <div className="grid grid-cols-2 gap-1.5">
                {PAYMENT_METHODS.map((pm) => (
                  <button
                    key={pm}
                    onClick={() => {
                      setMethod(pm);
                      if (pm === "Cash" || pm === "Bank / Raast") setAmountReceived(grandTotal);
                      if (pm === "Credit Sale") setAmountReceived(0);
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      method === pm
                        ? "border-[#14243A] bg-[#14243A] text-white"
                        : "border-[#E4E7EC] bg-[#F5F7FA] text-[#5F687C] hover:bg-[#E4E7EC]"
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="mb-1 block text-xs font-semibold text-[#5F687C]">
                Amount Received (PKR)
              </span>
              <input
                type="number"
                value={amountReceived}
                onChange={(e) => setAmountReceived(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 font-mono text-sm font-bold tabular outline-none focus:border-[#16A36A] focus:bg-white"
              />
            </label>

            <div className="flex justify-between rounded-lg bg-[#F5F7FA] px-3 py-2 text-sm">
              <span className="font-medium text-[#5F687C]">Balance Due</span>
              <span
                className={`font-mono font-bold tabular ${
                  balanceDue > 0 ? "text-[#DC3545]" : "text-[#16A36A]"
                }`}
              >
                {formatPKR(balanceDue)}
              </span>
            </div>

            <button
              onClick={() => setFinalized(true)}
              disabled={items.length === 0}
              className="w-full rounded-full bg-[#16A36A] py-2.5 text-sm font-semibold text-white transition hover:bg-[#128A59] disabled:opacity-50"
            >
              Finalize Invoice &amp; Post Stock
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E4E7EC] py-2 text-xs font-semibold text-[#182230] hover:bg-[#EFF1F4]">
                <Printer className="h-3.5 w-3.5" /> Print A4
              </button>
              <button className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E4E7EC] py-2 text-xs font-semibold text-[#182230] hover:bg-[#EFF1F4]">
                <Receipt className="h-3.5 w-3.5" /> 80mm Receipt
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
