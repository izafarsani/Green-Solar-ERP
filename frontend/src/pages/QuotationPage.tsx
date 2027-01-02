import { useState } from "react";
import { ArrowRight, CheckCircle2, Info, Minus, Plus, Printer, Trash2 } from "lucide-react";
import {
  useCreateQuotation,
  useCustomers,
  useProducts,
  useQuotations,
  useUpdateQuotationStatus,
  type ApiQuotation,
} from "../api/erpQueries";
import type { RouteId } from "../types/erp";
import { formatPKR } from "../utils/format";

export default function QuotationPage({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  const products = useProducts().data ?? [];
  const customers = useCustomers().data ?? [];
  const quotations = useQuotations().data ?? [];
  const createQuotation = useCreateQuotation();
  const updateStatus = useUpdateQuotationStatus();

  const [customerId, setCustomerId] = useState("");
  const [items, setItems] = useState<{ productId: string; qty: number }[]>([]);
  const [notes, setNotes] = useState(
    "Prices valid for 14 days subject to USD/PKR exchange stability.",
  );
  const [savedNo, setSavedNo] = useState<string | null>(null);

  const subtotal = items.reduce((sum, i) => {
    const p = products.find((pr) => pr.id === i.productId);
    return sum + (p ? p.salePrice * i.qty : 0);
  }, 0);

  const handleSave = async () => {
    if (items.length === 0) return;
    const res = await createQuotation.mutateAsync({
      customerId: customerId || null,
      customerName: customerId
        ? customers.find((c) => c.id === customerId)?.name
        : "Walk-in Customer",
      notes,
      items,
    });
    setSavedNo(res.data.quoteNo);
    setItems([]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14243A]">Quotations</h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Build customer solar quotes without reserving inventory stock
          </p>
        </div>
      </div>

      {savedNo && (
        <div className="flex items-center gap-2 rounded-[10px] border border-[#16A36A]/30 bg-[#C0FFD7]/60 px-4 py-3 text-sm font-medium text-[#003921]">
          <CheckCircle2 className="h-4 w-4" /> Quotation <strong className="font-mono">{savedNo}</strong> saved to PostgreSQL.
        </div>
      )}

      <div className="flex items-center gap-2.5 rounded-[10px] border border-[#38475F]/20 bg-[#D4E3FF]/45 px-4 py-2.5 text-xs font-medium text-[#0B1C32]">
        <Info className="h-4 w-4 shrink-0" />
        Quotations do not reserve or deduct inventory stock until converted into a posted invoice.
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-[#E4E7EC] bg-white p-4">
            <span className="text-[11px] font-semibold uppercase text-[#8E9194]">Quick Add:</span>
            {products.slice(0, 6).map((p) => (
              <button
                key={p.id}
                onClick={() =>
                  setItems((prev) =>
                    prev.some((x) => x.productId === p.id)
                      ? prev.map((x) => (x.productId === p.id ? { ...x, qty: x.qty + 1 } : x))
                      : [...prev, { productId: p.id, qty: 1 }],
                  )
                }
                className="rounded-full border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-1 text-xs font-medium hover:border-[#16A36A] hover:bg-[#ECFDF5]"
              >
                + {p.name}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase text-[#5F687C]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3 text-right">Avail</th>
                  <th className="px-4 py-3 text-center">Qty</th>
                  <th className="px-4 py-3 text-right">Unit Price</th>
                  <th className="px-4 py-3 text-right">Line Total</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {items.map((item) => {
                  const p = products.find((x) => x.id === item.productId);
                  if (!p) return null;
                  return (
                    <tr key={item.productId}>
                      <td className="px-4 py-3 font-semibold text-[#182230]">{p.name}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#5F687C] tabular">
                        {p.stock} {p.unit}
                      </td>
                      <td className="px-4 py-3">
                        <div className="mx-auto flex w-fit items-center rounded-lg border border-[#E4E7EC]">
                          <button
                            onClick={() =>
                              setItems((prev) =>
                                prev.map((x) =>
                                  x.productId === item.productId
                                    ? { ...x, qty: Math.max(1, x.qty - 1) }
                                    : x,
                                ),
                              )
                            }
                            className="p-1.5 text-[#5F687C]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-9 text-center font-mono text-xs font-bold">
                            {item.qty}
                          </span>
                          <button
                            onClick={() =>
                              setItems((prev) =>
                                prev.map((x) =>
                                  x.productId === item.productId ? { ...x, qty: x.qty + 1 } : x,
                                ),
                              )
                            }
                            className="p-1.5 text-[#5F687C]"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular">
                        {formatPKR(p.salePrice)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-bold tabular">
                        {formatPKR(p.salePrice * item.qty)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() =>
                            setItems((prev) => prev.filter((x) => x.productId !== item.productId))
                          }
                          className="p-1.5 text-[#8E9194] hover:text-[#DC3545]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {items.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#5F687C]">
                      Add equipment above to build a quotation.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-4">
            <label className="mb-1.5 block text-xs font-semibold text-[#5F687C]">
              Quotation Notes &amp; Validity Terms
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] p-3 text-sm outline-none focus:border-[#16A36A] focus:bg-white"
            />
          </div>

          {/* Saved Quotations */}
          <div className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white p-4">
            <h3 className="mb-3 text-sm font-semibold text-[#14243A]">Saved Quotations</h3>
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="border-b border-[#E4E7EC] text-[10px] uppercase text-[#5F687C]">
                <tr>
                  <th className="py-2">Quote #</th>
                  <th className="py-2">Customer</th>
                  <th className="py-2 text-right">Total</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {quotations.map((q) => (
                  <tr key={q.id}>
                    <td className="py-2.5 font-mono font-semibold text-[#14243A]">{q.quoteNo}</td>
                    <td className="py-2.5">{q.customerName}</td>
                    <td className="py-2.5 text-right font-mono font-semibold tabular">
                      {formatPKR(q.total)}
                    </td>
                    <td className="py-2.5">
                      <select
                        value={q.status}
                        onChange={(e) =>
                          updateStatus.mutate({
                            id: q.id,
                            status: e.target.value as ApiQuotation["status"],
                          })
                        }
                        className="rounded-md border border-[#E4E7EC] bg-[#F5F7FA] px-2 py-1 text-[11px] font-semibold"
                      >
                        {["DRAFT", "SENT", "ACCEPTED", "REJECTED", "EXPIRED", "CONVERTED"].map(
                          (s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ),
                        )}
                      </select>
                    </td>
                  </tr>
                ))}
                {quotations.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-[#5F687C]">
                      No saved quotations yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
            <p className="mb-2 text-xs font-semibold text-[#5F687C]">Quoted Customer</p>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm font-medium"
            >
              <option value="">Walk-in Customer</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3 rounded-[10px] border border-[#E4E7EC] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#14243A]">Quotation Summary</h2>
            <div className="flex justify-between text-sm">
              <span className="text-[#5F687C]">Equipment Subtotal</span>
              <span className="font-mono font-semibold tabular">{formatPKR(subtotal)}</span>
            </div>
            <div className="flex justify-between border-t border-[#E4E7EC] pt-3">
              <span className="font-bold text-[#14243A]">Quoted Total</span>
              <span className="font-mono text-xl font-bold text-[#14243A] tabular">
                {formatPKR(subtotal)}
              </span>
            </div>

            <button
              onClick={handleSave}
              disabled={items.length === 0 || createQuotation.isPending}
              className="w-full rounded-full bg-[#16A36A] py-2.5 text-sm font-semibold text-white hover:bg-[#128A59] disabled:opacity-50"
            >
              {createQuotation.isPending ? "Saving..." : "Save Quotation"}
            </button>
            <button
              onClick={() => onNavigate("pos")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#14243A] py-2 text-xs font-semibold text-[#14243A] hover:bg-[#14243A] hover:text-white"
            >
              Open POS to Invoice <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#E4E7EC] py-2 text-xs font-semibold hover:bg-[#EFF1F4]"
            >
              <Printer className="h-3.5 w-3.5" /> Print A4
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
