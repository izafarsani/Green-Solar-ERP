import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { PRODUCTS, RECENT_RECEIPTS, SUPPLIERS } from "../data/mockData";
import type { RouteId } from "../types/erp";
import { formatPKR } from "../utils/format";

export default function PurchasesPage({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  const [lines, setLines] = useState([
    { productId: "p4", qty: 4 },
    { productId: "p5", qty: 3 },
  ]);
  const [tradeDisc, setTradeDisc] = useState(15000);
  const [paidNow, setPaidNow] = useState(500000);
  const [selectedProd, setSelectedProd] = useState(PRODUCTS[0].id);

  const subtotal = lines.reduce((sum, l) => {
    const p = PRODUCTS.find((x) => x.id === l.productId);
    return sum + (p ? p.purchasePrice * l.qty : 0);
  }, 0);
  const totalUnits = lines.reduce((sum, l) => sum + l.qty, 0);
  const netTotal = Math.max(0, subtotal - tradeDisc);
  const payable = Math.max(0, netTotal - paidNow);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-mono text-2xl font-bold text-[#14243A]">
            PO-2026-0048 <span className="font-sans text-base font-medium text-[#5F687C]">(Receiving)</span>
          </h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            25 Dec 2026 · Receiving increases stock on hand and updates weighted average cost
          </p>
        </div>
        <button
          onClick={() => onNavigate("ledgers")}
          className="text-xs font-semibold text-[#16A36A] hover:underline"
        >
          Open Supplier Ledger →
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <div className="grid gap-3 rounded-[10px] border border-[#E4E7EC] bg-white p-4 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Supplier</span>
              <select className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm font-medium">
                {SUPPLIERS.map((s) => (
                  <option key={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">
                Supplier Invoice / Bilty #
              </span>
              <input
                defaultValue="SPD-KHI-99214"
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 font-mono text-sm"
              />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <select
                value={selectedProd}
                onChange={(e) => setSelectedProd(e.target.value)}
                className="flex-1 rounded-lg border border-[#E4E7EC] bg-white px-3 py-2 text-sm"
              >
                {PRODUCTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
              <button
                onClick={() =>
                  setLines((prev) =>
                    prev.some((l) => l.productId === selectedProd)
                      ? prev.map((l) =>
                          l.productId === selectedProd ? { ...l, qty: l.qty + 1 } : l,
                        )
                      : [...prev, { productId: selectedProd, qty: 1 }],
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg bg-[#14243A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#213148]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Line
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase text-[#5F687C]">
                <tr>
                  <th className="px-4 py-3">Product / Stock</th>
                  <th className="px-4 py-3">Buy Unit</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Fixed Cost</th>
                  <th className="px-4 py-3 text-right">Line Total</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {lines.map((line) => {
                  const p = PRODUCTS.find((x) => x.id === line.productId);
                  if (!p) return null;
                  return (
                    <tr key={line.productId}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#182230]">{p.name}</p>
                        <p className="text-[11px] text-[#5F687C]">Current stock: {p.stock} {p.unit}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5F687C]">{p.unit}</td>
                      <td className="px-4 py-3 text-right">
                        <input
                          type="number"
                          min={1}
                          value={line.qty}
                          onChange={(e) =>
                            setLines((prev) =>
                              prev.map((l) =>
                                l.productId === line.productId
                                  ? { ...l, qty: Math.max(1, Number(e.target.value) || 1) }
                                  : l,
                              ),
                            )
                          }
                          className="w-16 rounded border border-[#E4E7EC] px-2 py-1 text-right font-mono text-xs tabular"
                        />
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular">
                        {formatPKR(p.purchasePrice)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-bold tabular">
                        {formatPKR(p.purchasePrice * line.qty)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() =>
                            setLines((prev) => prev.filter((l) => l.productId !== line.productId))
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

          {/* Recent Stock Receipts */}
          <div className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white p-4">
            <h3 className="mb-3 text-sm font-semibold text-[#14243A]">Recent Stock Receipts</h3>
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4E7EC] text-[10px] uppercase text-[#5F687C]">
                <tr>
                  <th className="py-2">PO #</th>
                  <th className="py-2">Supplier</th>
                  <th className="py-2 text-right">Total</th>
                  <th className="py-2 text-right">Payable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {RECENT_RECEIPTS.map((r) => (
                  <tr key={r.poNo}>
                    <td className="py-2.5 font-mono font-semibold text-[#14243A]">{r.poNo}</td>
                    <td className="py-2.5 text-[#5F687C]">{r.supplier}</td>
                    <td className="py-2.5 text-right font-mono tabular">{formatPKR(r.total)}</td>
                    <td className="py-2.5 text-right font-mono font-semibold text-[#DC3545] tabular">
                      {r.payable > 0 ? formatPKR(r.payable) : "Paid"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <aside>
          <div className="space-y-3 rounded-[10px] border border-[#E4E7EC] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#14243A]">Receiving &amp; Payable Summary</h2>
            <div className="flex justify-between text-sm">
              <span className="text-[#5F687C]">Items Subtotal</span>
              <span className="font-mono font-semibold tabular">{formatPKR(subtotal)}</span>
            </div>
            <label className="flex items-center justify-between text-sm">
              <span className="text-[#5F687C]">Trade Discount</span>
              <input
                type="number"
                value={tradeDisc}
                onChange={(e) => setTradeDisc(Number(e.target.value) || 0)}
                className="w-28 rounded border border-[#E4E7EC] px-2 py-1 text-right font-mono text-xs tabular"
              />
            </label>
            <div className="flex justify-between text-xs text-[#5F687C]">
              <span>Base Units Receiving</span>
              <span className="font-mono font-semibold">{totalUnits} pcs</span>
            </div>
            <div className="flex justify-between border-t border-[#E4E7EC] pt-3">
              <span className="font-bold text-[#14243A]">Net Purchase Total</span>
              <span className="font-mono text-lg font-bold text-[#14243A] tabular">
                {formatPKR(netTotal)}
              </span>
            </div>
            <label className="block pt-1">
              <span className="mb-1 block text-xs font-semibold text-[#5F687C]">
                Amount Paid Now (PKR)
              </span>
              <input
                type="number"
                value={paidNow}
                onChange={(e) => setPaidNow(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 font-mono text-sm font-bold tabular"
              />
            </label>
            <div className="flex justify-between rounded-lg bg-[#FFF8F6] px-3 py-2 text-sm">
              <span className="text-[#5F687C]">Added to Payable</span>
              <span className="font-mono font-bold text-[#DC3545] tabular">
                {formatPKR(payable)}
              </span>
            </div>
            <button className="w-full rounded-full bg-[#16A36A] py-2.5 text-sm font-semibold text-white hover:bg-[#128A59]">
              Post Purchase &amp; Receive Stock
            </button>
            <button className="w-full rounded-full border border-[#E4E7EC] py-2 text-xs font-semibold text-[#182230] hover:bg-[#EFF1F4]">
              Record Purchase Return
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
