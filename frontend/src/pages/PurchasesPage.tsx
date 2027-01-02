import { useState, type FormEvent } from "react";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import {
  useCreatePurchase,
  useCreateSupplier,
  useProducts,
  usePurchases,
  useReportSummary,
  useSuppliers,
} from "../api/erpQueries";
import Modal from "../components/Modal";
import type { RouteId } from "../types/erp";
import { formatPKR } from "../utils/format";

export default function PurchasesPage({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  const products = useProducts().data ?? [];
  const suppliers = useSuppliers().data ?? [];
  const receipts = usePurchases().data ?? [];
  const balances = useReportSummary().data?.balances;
  const createPurchase = useCreatePurchase();
  const createSupplier = useCreateSupplier();

  const [supplierId, setSupplierId] = useState("");
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [supplierError, setSupplierError] = useState<string | null>(null);
  const [biltyNo, setBiltyNo] = useState("");
  const [selectedProd, setSelectedProd] = useState("");
  const [lines, setLines] = useState<{ productId: string; qty: number }[]>([]);
  const [tradeDisc, setTradeDisc] = useState(0);
  const [paidNow, setPaidNow] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Bank Transfer" | "Raast">("Cash");
  const [savedPo, setSavedPo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeSupplierId = supplierId || suppliers[0]?.id || "";
  const activeProductId = selectedProd || products[0]?.id || "";

  const subtotal = lines.reduce((sum, l) => {
    const p = products.find((x) => x.id === l.productId);
    return sum + (p ? p.purchasePrice * l.qty : 0);
  }, 0);
  const totalUnits = lines.reduce((sum, l) => sum + l.qty, 0);
  const netTotal = Math.max(0, subtotal - tradeDisc);
  const payable = Math.max(0, netTotal - paidNow);

  const handlePost = async () => {
    if (!activeSupplierId || lines.length === 0) return;
    setError(null);
    try {
      const res = await createPurchase.mutateAsync({
        supplierId: activeSupplierId,
        supplierInvoiceNo: biltyNo || undefined,
        tradeDiscount: tradeDisc,
        paid: paidNow,
        paymentMethod,
        items: lines,
      });
      setSavedPo(res.data.poNo);
      setLines([]);
      setBiltyNo("");
      setTradeDisc(0);
      setPaidNow(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to post purchase");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#14243A]">Purchases &amp; Stock Receiving</h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Receiving increases stock on hand and updates weighted average cost atomically
          </p>
        </div>
        <button
          onClick={() => onNavigate("ledgers")}
          className="text-xs font-semibold text-[#16A36A] hover:underline"
        >
          Open Supplier Ledger →
        </button>
      </div>

      {savedPo && (
        <div className="flex items-center gap-2 rounded-[10px] border border-[#16A36A]/30 bg-[#C0FFD7]/60 px-4 py-3 text-sm font-medium text-[#003921]">
          <CheckCircle2 className="h-4 w-4" /> Purchase <strong className="font-mono">{savedPo}</strong> posted! Stock &amp; supplier ledger updated.
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-[#FFDAD6] px-4 py-2.5 text-sm font-medium text-[#93000A]">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-4 lg:col-span-2">
          <div className="grid gap-3 rounded-[10px] border border-[#E4E7EC] bg-white p-4 sm:grid-cols-2">
            <div className="block text-xs">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-semibold text-[#5F687C]">Supplier</span>
                <button
                  type="button"
                  onClick={() => {
                    setSupplierError(null);
                    setShowSupplierModal(true);
                  }}
                  className="font-semibold text-[#16A36A] hover:underline"
                >
                  + New Supplier
                </button>
              </div>
              <select
                value={activeSupplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm font-medium"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">
                Supplier Invoice / Bilty #
              </span>
              <input
                value={biltyNo}
                onChange={(e) => setBiltyNo(e.target.value)}
                placeholder="e.g. SPD-KHI-99214"
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 font-mono text-sm"
              />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <select
                value={activeProductId}
                onChange={(e) => setSelectedProd(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-[#E4E7EC] bg-white px-3 py-2 text-sm"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku})
                  </option>
                ))}
              </select>
              <button
                onClick={() => {
                  if (!activeProductId) return;
                  setLines((prev) =>
                    prev.some((l) => l.productId === activeProductId)
                      ? prev.map((l) =>
                          l.productId === activeProductId ? { ...l, qty: l.qty + 1 } : l,
                        )
                      : [...prev, { productId: activeProductId, qty: 1 }],
                  );
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#14243A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#213148]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Line
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase text-[#5F687C]">
                <tr>
                  <th className="px-4 py-3">Product / Stock</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Unit Cost</th>
                  <th className="px-4 py-3 text-right">Line Total</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {lines.map((line) => {
                  const p = products.find((x) => x.id === line.productId);
                  if (!p) return null;
                  return (
                    <tr key={line.productId}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#182230]">{p.name}</p>
                        <p className="text-[11px] text-[#5F687C]">
                          Current stock: {p.stock} {p.unit}
                        </p>
                      </td>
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
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular">
                        {formatPKR(p.purchasePrice)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-bold tabular">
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
                {lines.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#5F687C]">
                      Select a product above and click <strong>Add Line</strong>.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white p-4">
            <h3 className="mb-3 text-sm font-semibold text-[#14243A]">Recent Stock Receipts</h3>
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead className="border-b border-[#E4E7EC] text-[10px] uppercase text-[#5F687C]">
                <tr>
                  <th className="py-2">PO #</th>
                  <th className="py-2">Supplier</th>
                  <th className="py-2 text-right">Total</th>
                  <th className="py-2 text-right">Payable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {receipts.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap py-2.5 font-mono font-semibold text-[#14243A]">
                      {r.poNo}
                    </td>
                    <td className="py-2.5 text-[#5F687C]">{r.supplier.name}</td>
                    <td className="whitespace-nowrap py-2.5 text-right font-mono tabular">
                      {formatPKR(r.total)}
                    </td>
                    <td className="whitespace-nowrap py-2.5 text-right font-mono font-semibold text-[#DC3545] tabular">
                      {r.payable > 0 ? formatPKR(r.payable) : "Paid"}
                    </td>
                  </tr>
                ))}
                {receipts.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-[#5F687C]">
                      No purchase receipts recorded yet.
                    </td>
                  </tr>
                )}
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
            {balances && (
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#F5F7FA] p-2.5 text-xs">
                <div>
                  <span className="text-[#5F687C]">Available Cash</span>
                  <p
                    className={`font-mono font-bold tabular ${
                      balances.cash <= 0 ? "text-[#DC3545]" : "text-[#16A36A]"
                    }`}
                  >
                    {formatPKR(Math.max(0, balances.cash))}
                  </p>
                </div>
                <div>
                  <span className="text-[#5F687C]">Bank / Raast</span>
                  <p
                    className={`font-mono font-bold tabular ${
                      balances.bankRaast <= 0 ? "text-[#DC3545]" : "text-[#16A36A]"
                    }`}
                  >
                    {formatPKR(Math.max(0, balances.bankRaast))}
                  </p>
                </div>
              </div>
            )}
            <label className="block pt-1">
              <span className="mb-1 block text-xs font-semibold text-[#5F687C]">
                Payment Channel
              </span>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as "Cash" | "Bank Transfer" | "Raast")
                }
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm font-medium outline-none focus:border-[#16A36A] focus:bg-white"
              >
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Raast">Raast</option>
              </select>
            </label>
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
            <button
              onClick={handlePost}
              disabled={lines.length === 0 || !activeSupplierId || createPurchase.isPending}
              className="w-full rounded-full bg-[#16A36A] py-2.5 text-sm font-semibold text-white hover:bg-[#128A59] disabled:opacity-50"
            >
              {createPurchase.isPending ? "Posting..." : "Post Purchase & Receive Stock"}
            </button>
          </div>
        </aside>
      </div>
      {showSupplierModal && (
        <Modal title="Add New Supplier" onClose={() => setShowSupplierModal(false)}>
          <form
            onSubmit={async (e: FormEvent<HTMLFormElement>) => {
              e.preventDefault();
              setSupplierError(null);
              const fd = new FormData(e.currentTarget);
              try {
                const res = await createSupplier.mutateAsync({
                  name: String(fd.get("name") || "").trim(),
                  phone: String(fd.get("phone") || "").trim(),
                  city: String(fd.get("city") || "Lahore").trim(),
                  payable: Number(fd.get("payable") || 0),
                });
                setSupplierId(res.data.id);
                setShowSupplierModal(false);
              } catch (err) {
                setSupplierError(err instanceof Error ? err.message : "Failed to add supplier");
              }
            }}
            className="space-y-3"
          >
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Supplier Name *</span>
              <input
                name="name"
                required
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs">
                <span className="mb-1 block font-semibold text-[#5F687C]">Phone *</span>
                <input
                  name="phone"
                  required
                  className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs">
                <span className="mb-1 block font-semibold text-[#5F687C]">City</span>
                <input
                  name="city"
                  defaultValue="Lahore"
                  className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
                />
              </label>
            </div>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Opening Payable (PKR)</span>
              <input
                name="payable"
                type="number"
                min={0}
                defaultValue={0}
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 font-mono text-sm"
              />
            </label>
            {supplierError && (
              <p className="rounded-lg bg-[#FFDAD6] px-3 py-2 text-xs font-medium text-[#93000A]">
                {supplierError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowSupplierModal(false)}
                className="rounded-full border border-[#E4E7EC] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createSupplier.isPending}
                className="rounded-full bg-[#16A36A] px-5 py-2 text-xs font-semibold text-white"
              >
                {createSupplier.isPending ? "Saving..." : "Save Supplier"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
