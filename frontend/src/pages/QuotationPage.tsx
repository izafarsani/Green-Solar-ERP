import { useState } from "react";
import { ArrowRight, FileDown, Info, Minus, Plus, Printer, Trash2 } from "lucide-react";
import { INITIAL_CUSTOMERS, PRODUCTS } from "../data/mockData";
import type { RouteId } from "../types/erp";
import { formatPKR } from "../utils/format";

export default function QuotationPage({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  const [status, setStatus] = useState("Accepted");
  const [items, setItems] = useState([
    { productId: "p2", qty: 16 },
    { productId: "p3", qty: 1 },
    { productId: "p6", qty: 1 },
  ]);
  const [notes, setNotes] = useState(
    "Prices valid for 14 days subject to USD/PKR exchange stability. Standard manufacturer warranty applies on panels & hybrid inverter. Installation structure & civil work quoted separately.",
  );

  const subtotal = items.reduce((sum, i) => {
    const p = PRODUCTS.find((pr) => pr.id === i.productId);
    return sum + (p ? p.salePrice * i.qty : 0);
  }, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-mono text-2xl font-bold text-[#14243A]">QT-2026-0089</h1>
            <span className="rounded-full bg-[#C0FFD7] px-2.5 py-0.5 text-[11px] font-semibold text-[#003921]">
              {status}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#5F687C]">
            Issued 25 Dec 2026 · Valid until 08 Jan 2027
          </p>
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg border border-[#E4E7EC] bg-white px-3 py-2 text-xs font-semibold text-[#14243A] outline-none"
        >
          {["Draft", "Sent", "Accepted", "Rejected", "Expired", "Converted"].map((s) => (
            <option key={s} value={s}>
              Status: {s}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2.5 rounded-[10px] border border-[#38475F]/20 bg-[#D4E3FF]/45 px-4 py-2.5 text-xs font-medium text-[#0B1C32]">
        <Info className="h-4 w-4 shrink-0" />
        Quotations do not reserve or deduct inventory stock until converted into a posted invoice.
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2 rounded-[10px] border border-[#E4E7EC] bg-white p-4">
            <span className="text-[11px] font-semibold uppercase text-[#8E9194]">Quick Add:</span>
            {PRODUCTS.slice(0, 5).map((p) => (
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
                + {p.name.split(" ").slice(0, 2).join(" ")}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase text-[#5F687C]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3 text-right">Avail</th>
                  <th className="px-4 py-3 text-center">Qty</th>
                  <th className="px-4 py-3 text-right">Fixed Price</th>
                  <th className="px-4 py-3 text-right">Line Total</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {items.map((item) => {
                  const p = PRODUCTS.find((x) => x.id === item.productId);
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
                      <td className="px-4 py-3 text-right font-mono text-xs tabular">
                        {formatPKR(p.salePrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-bold tabular">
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
              </tbody>
            </table>
          </div>

          <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-4">
            <label className="mb-1.5 block text-xs font-semibold text-[#5F687C]">
              Quotation Notes &amp; Validity Terms
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] p-3 text-sm outline-none focus:border-[#16A36A] focus:bg-white"
            />
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
            <p className="mb-2 text-xs font-semibold text-[#5F687C]">Quoted Customer</p>
            <select className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm font-medium">
              {INITIAL_CUSTOMERS.map((c) => (
                <option key={c.id}>{c.name}</option>
              ))}
            </select>
            <p className="mt-2 text-xs text-[#5F687C]">
              Phone: +92 300 8842109 · Valid until 08 Jan 2027
            </p>
          </div>

          <div className="space-y-3 rounded-[10px] border border-[#E4E7EC] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#14243A]">Quotation Summary</h2>
            <div className="flex justify-between text-sm">
              <span className="text-[#5F687C]">Equipment Subtotal</span>
              <span className="font-mono font-semibold tabular">{formatPKR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs text-[#5F687C]">
              <span>Tax (Disabled)</span>
              <span className="font-mono">PKR 0</span>
            </div>
            <div className="flex justify-between border-t border-[#E4E7EC] pt-3">
              <span className="font-bold text-[#14243A]">Quoted Total</span>
              <span className="font-mono text-xl font-bold text-[#14243A] tabular">
                {formatPKR(subtotal)}
              </span>
            </div>

            <button
              onClick={() => onNavigate("pos")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#16A36A] py-2.5 text-sm font-semibold text-white hover:bg-[#128A59]"
            >
              Convert to Invoice <ArrowRight className="h-4 w-4" />
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E4E7EC] py-2 text-xs font-semibold hover:bg-[#EFF1F4]">
                <Printer className="h-3.5 w-3.5" /> Print A4
              </button>
              <button className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#E4E7EC] py-2 text-xs font-semibold hover:bg-[#EFF1F4]">
                <FileDown className="h-3.5 w-3.5" /> Share PDF
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
