import { useState, type FormEvent } from "react";
import { Plus, Printer, Wallet } from "lucide-react";
import {
  useCreateSupplier,
  useCustomers,
  useRecordCustomerReceipt,
  useRecordSupplierPayment,
  useReportSummary,
  useSuppliers,
} from "../api/erpQueries";
import Modal from "../components/Modal";
import type { RouteId } from "../types/erp";
import { formatPKR, formatShortPKR } from "../utils/format";

export default function LedgersPage({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  const customers = useCustomers().data ?? [];
  const suppliers = useSuppliers().data ?? [];
  const balances = useReportSummary().data?.balances;
  const recordReceipt = useRecordCustomerReceipt();
  const recordPayment = useRecordSupplierPayment();
  const createSupplier = useCreateSupplier();

  const [tab, setTab] = useState<"customers" | "suppliers">("customers");
  const [selectedId, setSelectedId] = useState<string>("");
  const [selectedSupId, setSelectedSupId] = useState<string>("");
  const [showMoneyModal, setShowMoneyModal] = useState(false);
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [supplierError, setSupplierError] = useState<string | null>(null);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState("Bank / Raast");
  const [notes, setNotes] = useState("");
  const [moneyError, setMoneyError] = useState<string | null>(null);

  const handleCreateSupplier = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSupplierError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await createSupplier.mutateAsync({
        name: String(fd.get("name") || "").trim(),
        phone: String(fd.get("phone") || "").trim(),
        city: String(fd.get("city") || "Lahore").trim(),
        address: String(fd.get("address") || "").trim() || undefined,
        payable: Number(fd.get("payable") || 0),
      });
      setSelectedSupId(res.data.id);
      setShowSupplierModal(false);
    } catch (err) {
      setSupplierError(err instanceof Error ? err.message : "Failed to add supplier");
    }
  };

  const activeCustomer = customers.find((c) => c.id === selectedId) ?? customers[0];
  const activeSupplier = suppliers.find((s) => s.id === selectedSupId) ?? suppliers[0];

  const totalReceivable = customers.reduce((s, c) => s + c.balance, 0);
  const totalPayable = suppliers.reduce((s, x) => s + x.payable, 0);

  const handleMoneySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    setMoneyError(null);
    try {
      if (tab === "customers" && activeCustomer) {
        await recordReceipt.mutateAsync({ id: activeCustomer.id, amount, method, notes: notes || undefined });
      } else if (tab === "suppliers" && activeSupplier) {
        await recordPayment.mutateAsync({ id: activeSupplier.id, amount, method, notes: notes || undefined });
      }
      setShowMoneyModal(false);
      setAmount(0);
      setNotes("");
    } catch (err) {
      setMoneyError(err instanceof Error ? err.message : "Payment blocked: insufficient funds");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="inline-flex rounded-lg border border-[#E4E7EC] bg-white p-1">
          <button
            onClick={() => setTab("customers")}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold ${
              tab === "customers" ? "bg-[#14243A] text-white" : "text-[#5F687C]"
            }`}
          >
            Customers ({formatShortPKR(totalReceivable)})
          </button>
          <button
            onClick={() => setTab("suppliers")}
            className={`rounded-md px-4 py-1.5 text-xs font-semibold ${
              tab === "suppliers" ? "bg-[#14243A] text-white" : "text-[#5F687C]"
            }`}
          >
            Suppliers ({formatShortPKR(totalPayable)})
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E7EC] bg-white px-4 py-2 text-xs font-semibold hover:bg-[#EFF1F4]"
          >
            <Printer className="h-3.5 w-3.5" /> Print Statement
          </button>
          <button
            onClick={() => {
              setMoneyError(null);
              setShowMoneyModal(true);
            }}
            disabled={tab === "customers" ? !activeCustomer : !activeSupplier}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#14243A] bg-white px-4 py-2 text-xs font-semibold text-[#14243A] hover:bg-[#14243A] hover:text-white disabled:opacity-50"
          >
            <Wallet className="h-3.5 w-3.5" />
            {tab === "customers" ? "Record Receipt" : "Record Payment"}
          </button>
          <button
            onClick={() => {
              if (tab === "customers") {
                onNavigate("add-customer");
              } else {
                setSupplierError(null);
                setShowSupplierModal(true);
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#128A59]"
          >
            <Plus className="h-3.5 w-3.5" /> {tab === "customers" ? "New Customer" : "New Supplier"}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <aside className="rounded-[10px] border border-[#E4E7EC] bg-white p-3">
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-[#5F687C]">
            {tab === "customers" ? "Customer Accounts" : "Supplier Accounts"}
          </p>
          <div className="space-y-1">
            {tab === "customers"
              ? customers.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition ${
                      activeCustomer?.id === c.id ? "bg-[#14243A] text-white" : "hover:bg-[#F5F7FA]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{c.name}</p>
                      <p
                        className={`text-[11px] ${
                          activeCustomer?.id === c.id ? "text-[#B7C7E4]" : "text-[#5F687C]"
                        }`}
                      >
                        {c.phone}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-bold tabular">
                      {formatShortPKR(c.balance)}
                    </span>
                  </button>
                ))
              : suppliers.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSelectedSupId(s.id)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition ${
                      activeSupplier?.id === s.id ? "bg-[#14243A] text-white" : "hover:bg-[#F5F7FA]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{s.name}</p>
                      <p
                        className={`text-[11px] ${
                          activeSupplier?.id === s.id ? "text-[#B7C7E4]" : "text-[#5F687C]"
                        }`}
                      >
                        {s.phone}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-bold tabular">
                      {formatShortPKR(s.payable)}
                    </span>
                  </button>
                ))}
          </div>
        </aside>

        <section className="min-w-0 rounded-[10px] border border-[#E4E7EC] bg-white lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E7EC] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#14243A]">
                Statement:{" "}
                {tab === "customers"
                  ? activeCustomer?.name ?? "None"
                  : activeSupplier?.name ?? "None"}
              </h2>
              <p className="text-xs text-[#5F687C]">
                {tab === "customers"
                  ? activeCustomer
                    ? `${activeCustomer.city} · ${activeCustomer.terms}`
                    : "Select or create a customer"
                  : activeSupplier?.city ?? ""}
              </p>
            </div>
            {(tab === "customers" ? activeCustomer : activeSupplier) && (
              <span className="rounded-full bg-[#FFEEDB] px-3 py-1 font-mono text-xs font-bold text-[#402D0C] tabular">
                Balance:{" "}
                {formatPKR(
                  tab === "customers"
                    ? activeCustomer?.balance ?? 0
                    : activeSupplier?.payable ?? 0,
                )}
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase text-[#5F687C]">
                <tr>
                  <th className="whitespace-nowrap px-5 py-3">Date</th>
                  <th className="whitespace-nowrap px-5 py-3">Document</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Debit</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Credit</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Running Bal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {((tab === "customers" ? activeCustomer?.ledgerEntries : activeSupplier?.ledgerEntries) ?? []).map(
                  (row) => (
                    <tr key={row.id} className="hover:bg-[#F5F7FA]/70">
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-[#5F687C]">
                        {new Date(row.date).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 font-mono text-xs font-semibold text-[#14243A]">
                        {row.document}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-xs tabular">
                        {row.debit > 0 ? formatPKR(row.debit) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-xs text-[#16A36A] tabular">
                        {row.credit > 0 ? formatPKR(row.credit) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-xs font-bold text-[#14243A] tabular">
                        {formatPKR(row.runningBal)}
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {showMoneyModal && (
        <Modal
          title={
            tab === "customers"
              ? `Record Receipt — ${activeCustomer?.name}`
              : `Record Payment — ${activeSupplier?.name}`
          }
          onClose={() => setShowMoneyModal(false)}
        >
          <form onSubmit={handleMoneySubmit} className="space-y-3">
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Amount (PKR) *</span>
              <input
                type="number"
                required
                min={1}
                value={amount || ""}
                onChange={(e) => setAmount(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 font-mono text-sm"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Method</span>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              >
                <option>Bank / Raast</option>
                <option>Cash</option>
                <option>Bank Transfer</option>
              </select>
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Notes</span>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Reference # or notes"
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              />
            </label>
            {tab === "suppliers" && balances && (
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#F5F7FA] p-2.5 text-xs">
                <div>
                  <span className="text-[#5F687C]">Available Cash</span>
                  <p className={`font-mono font-bold tabular ${balances.cash <= 0 ? "text-[#DC3545]" : "text-[#16A36A]"}`}>
                    {formatPKR(Math.max(0, balances.cash))}
                  </p>
                </div>
                <div>
                  <span className="text-[#5F687C]">Available Bank / Raast</span>
                  <p className={`font-mono font-bold tabular ${balances.bankRaast <= 0 ? "text-[#DC3545]" : "text-[#16A36A]"}`}>
                    {formatPKR(Math.max(0, balances.bankRaast))}
                  </p>
                </div>
              </div>
            )}
            {moneyError && (
              <p className="rounded-lg bg-[#FFDAD6] px-3 py-2 text-xs font-medium text-[#93000A]">
                {moneyError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowMoneyModal(false)}
                className="rounded-full border border-[#E4E7EC] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={recordReceipt.isPending || recordPayment.isPending}
                className="rounded-full bg-[#16A36A] px-5 py-2 text-xs font-semibold text-white"
              >
                Save Entry
              </button>
            </div>
          </form>
        </Modal>
      )}
      {showSupplierModal && (
        <Modal title="Add New Supplier" onClose={() => setShowSupplierModal(false)}>
          <form onSubmit={handleCreateSupplier} className="space-y-3">
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Supplier Name *</span>
              <input
                name="name"
                required
                placeholder="e.g. SunPower Distributors Karachi"
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs">
                <span className="mb-1 block font-semibold text-[#5F687C]">Phone *</span>
                <input
                  name="phone"
                  required
                  placeholder="+92 300 0000000"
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
              <span className="mb-1 block font-semibold text-[#5F687C]">Address</span>
              <input
                name="address"
                placeholder="Optional office/warehouse address"
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              />
            </label>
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
