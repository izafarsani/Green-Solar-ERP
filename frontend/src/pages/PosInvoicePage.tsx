import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Minus,
  Plus,
  Printer,
  Receipt,
  Search,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useCreateInvoice, useCustomers, useProducts } from "../api/erpQueries";
import type { RouteId } from "../types/erp";
import { formatPKR } from "../utils/format";

interface LineItem {
  productId: string;
  qty: number;
  lineDisc: number;
}

const PAYMENT_OPTIONS = [
  { label: "Cash", value: "CASH" },
  { label: "Bank / Raast", value: "BANK_RAAST" },
  { label: "Partial Payment", value: "PARTIAL" },
  { label: "Credit Sale", value: "CREDIT" },
] as const;

export default function PosInvoicePage({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  const productsQuery = useProducts();
  const customersQuery = useCustomers();
  const createInvoice = useCreateInvoice();

  const products = productsQuery.data ?? [];
  const customers = customersQuery.data ?? [];

  const [items, setItems] = useState<LineItem[]>([]);
  const [customerId, setCustomerId] = useState<string>("");
  const [discMode, setDiscMode] = useState<"PKR" | "%">("PKR");
  const [discValue, setDiscValue] = useState(0);
  const [method, setMethod] = useState<"CASH" | "BANK_RAAST" | "PARTIAL" | "CREDIT">("CASH");
  const [amountReceived, setAmountReceived] = useState(0);
  const [search, setSearch] = useState("");
  const [postedInvoiceNo, setPostedInvoiceNo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products
      .filter((p) => `${p.name} ${p.sku} ${p.brand}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [products, search]);

  const addProduct = (productId: string) => {
    setPostedInvoiceNo(null);
    setError(null);
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) => (i.productId === productId ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { productId, qty: 1, lineDisc: 0 }];
    });
  };

  const subtotal = items.reduce((sum, item) => {
    const p = products.find((pr) => pr.id === item.productId);
    if (!p) return sum;
    return sum + Math.max(0, p.salePrice * item.qty - item.lineDisc);
  }, 0);

  const invoiceDiscount =
    discMode === "%" ? Math.round((subtotal * discValue) / 100) : discValue;
  const grandTotal = Math.max(0, subtotal - invoiceDiscount);
  const effectivePaid =
    method === "CASH" || method === "BANK_RAAST"
      ? grandTotal
      : method === "CREDIT"
        ? 0
        : amountReceived;
  const balanceDue = Math.max(0, grandTotal - effectivePaid);

  const handleFinalize = async () => {
    if (items.length === 0) return;
    setError(null);
    try {
      const res = await createInvoice.mutateAsync({
        customerId: customerId || null,
        customerName: customerId
          ? customers.find((c) => c.id === customerId)?.name
          : "Walk-in Retail",
        invoiceDiscount,
        amountReceived: effectivePaid,
        method,
        items: items.map((i) => ({
          productId: i.productId,
          qty: i.qty,
          lineDiscount: i.lineDisc,
        })),
      });
      setPostedInvoiceNo(res.data.invoiceNo);
      setItems([]);
      setDiscValue(0);
      setAmountReceived(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post invoice");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#14243A]">Create Invoice / POS</h1>
            <span className="rounded-full bg-[#EFF1F4] px-2.5 py-0.5 text-[11px] font-semibold text-[#5F687C]">
              Tax: Disabled (0%)
            </span>
          </div>
          <p className="mt-1 text-sm text-[#5F687C]">
            Stock deducted &amp; cost captured atomically in PostgreSQL on finalize
          </p>
        </div>
        <button
          onClick={() => onNavigate("daily-sales")}
          className="text-xs font-semibold text-[#16A36A] hover:underline"
        >
          ← Back to Daily Sales
        </button>
      </div>

      {postedInvoiceNo && (
        <div className="flex items-center gap-2.5 rounded-[10px] border border-[#16A36A]/30 bg-[#C0FFD7]/60 px-4 py-3 text-sm font-medium text-[#003921]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Invoice <strong className="font-mono">{postedInvoiceNo}</strong> posted! Stock deducted and
          ledger updated in PostgreSQL.
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-[#FFDAD6] px-4 py-2.5 text-sm font-medium text-[#93000A]">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <div className="space-y-3 rounded-[10px] border border-[#E4E7EC] bg-white p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#8E9194]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU, brand, or product name..."
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#16A36A] focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#8E9194]">
                Quick Pick:
              </span>
              {searchResults.map((p) => (
                <button
                  key={p.id}
                  onClick={() => addProduct(p.id)}
                  className="rounded-full border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-1 text-xs font-medium text-[#182230] hover:border-[#16A36A] hover:bg-[#ECFDF5] hover:text-[#005232]"
                >
                  + {p.name} ({p.stock})
                </button>
              ))}
              {products.length === 0 && (
                <span className="text-xs text-[#5F687C]">
                  No products yet. Add products in Inventory first.
                </span>
              )}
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
                  const p = products.find((pr) => pr.id === item.productId);
                  if (!p) return null;
                  const remaining = p.stock - item.qty;
                  const lineTotal = Math.max(0, p.salePrice * item.qty - item.lineDisc);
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
                            onClick={() =>
                              setItems((prev) =>
                                prev.map((i) =>
                                  i.productId === item.productId
                                    ? { ...i, qty: Math.max(1, i.qty - 1) }
                                    : i,
                                ),
                              )
                            }
                            className="p-1.5 text-[#5F687C] hover:bg-[#EFF1F4]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-9 text-center font-mono text-xs font-bold tabular">
                            {item.qty}
                          </span>
                          <button
                            onClick={() =>
                              setItems((prev) =>
                                prev.map((i) =>
                                  i.productId === item.productId ? { ...i, qty: i.qty + 1 } : i,
                                ),
                              )
                            }
                            className="p-1.5 text-[#5F687C] hover:bg-[#EFF1F4]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular">
                        {formatPKR(p.salePrice)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <input
                          type="number"
                          min={0}
                          value={item.lineDisc}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((i) =>
                                i.productId === item.productId
                                  ? { ...i, lineDisc: Math.max(0, Number(e.target.value) || 0) }
                                  : i,
                              ),
                            )
                          }
                          className="w-24 rounded-md border border-[#E4E7EC] px-2 py-1 text-right font-mono text-xs tabular outline-none focus:border-[#16A36A]"
                        />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-bold text-[#14243A] tabular">
                        {formatPKR(lineTotal)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() =>
                            setItems((prev) => prev.filter((i) => i.productId !== item.productId))
                          }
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
                      No items added yet. Click any product in Quick Pick above to add it.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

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
              onChange={(e) => {
                const nextId = e.target.value;
                setCustomerId(nextId);
                if (!nextId && (method === "PARTIAL" || method === "CREDIT")) {
                  setMethod("CASH");
                  setAmountReceived(0);
                }
              }}
              className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm font-medium outline-none focus:border-[#16A36A]"
            >
              <option value="">Walk-in Retail</option>
              {customers.map((c) => (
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
              <div className="flex justify-between border-t border-[#E4E7EC] pt-3">
                <span className="font-bold text-[#14243A]">Grand Total</span>
                <span className="font-mono text-xl font-bold text-[#14243A] tabular">
                  {formatPKR(grandTotal)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {PAYMENT_OPTIONS.map((pm) => {
                const requiresCustomer =
                  !customerId && (pm.value === "PARTIAL" || pm.value === "CREDIT");
                return (
                  <button
                    key={pm.value}
                    type="button"
                    disabled={requiresCustomer}
                    title={
                      requiresCustomer
                        ? "Add or select a customer account for partial/credit payment"
                        : undefined
                    }
                    onClick={() => setMethod(pm.value)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                      method === pm.value
                        ? "border-[#14243A] bg-[#14243A] text-white"
                        : "border-[#E4E7EC] bg-[#F5F7FA] text-[#5F687C] hover:bg-[#E4E7EC]"
                    }`}
                  >
                    {pm.label}
                  </button>
                );
              })}
            </div>
            {!customerId && (
              <p className="rounded-lg bg-[#FFEEDB]/70 px-3 py-2 text-[11px] font-medium text-[#402D0C]">
                Walk-in customers must pay in full.{" "}
                <button
                  type="button"
                  onClick={() => onNavigate("add-customer")}
                  className="font-bold underline"
                >
                  Add customer
                </button>{" "}
                first for partial or credit payment.
              </p>
            )}

            {method === "PARTIAL" && (
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-[#5F687C]">
                  Amount Received (PKR)
                </span>
                <input
                  type="number"
                  value={amountReceived}
                  onChange={(e) => setAmountReceived(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 font-mono text-sm font-bold tabular"
                />
              </label>
            )}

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
              onClick={handleFinalize}
              disabled={items.length === 0 || createInvoice.isPending}
              className="w-full rounded-full bg-[#16A36A] py-2.5 text-sm font-semibold text-white transition hover:bg-[#128A59] disabled:opacity-50"
            >
              {createInvoice.isPending ? "Posting Invoice..." : "Finalize Invoice & Post Stock"}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E4E7EC] py-2 text-xs font-semibold hover:bg-[#EFF1F4]"
              >
                <Printer className="h-3.5 w-3.5" /> Print A4
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E4E7EC] py-2 text-xs font-semibold hover:bg-[#EFF1F4]"
              >
                <Receipt className="h-3.5 w-3.5" /> 80mm Receipt
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
