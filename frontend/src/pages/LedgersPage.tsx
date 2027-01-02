import { useState, type FormEvent } from "react";
import { Printer, Users, Wallet } from "lucide-react";
import {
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

  const [tab, setTab] = useState<"customers" | "suppliers">("customers");
  const [selectedId, setSelectedId] = useState<string>("");
  const [selectedSupId, setSelectedSupId] = useState<string>("");
  const [showMoneyModal, setShowMoneyModal] = useState(false);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState("Bank / Raast");
  const [notes, setNotes] = useState("");
  const [moneyError, setMoneyError] = useState<string | null>(null);

  const activeCustomer = customers.find((c) => c.id === selectedId) ?? customers[0];
  const activeSupplier = suppliers.find((s) => s.id === selectedSupId) ?? suppliers[0];

  // Dynamic summary totals that change when switching Customer / Supplier tab
  const customerPending = customers.reduce((s, c) => s + Math.max(0, c.balance), 0);
  const customerEntries = customers.flatMap((c) => c.ledgerEntries);
  const customerDebit = customerEntries.reduce((s, e) => s + e.debit, 0);
  const customerCredit = customerEntries.reduce((s, e) => s + e.credit, 0);

  const supplierPending = suppliers.reduce((s, x) => s + Math.max(0, x.payable), 0);
  const supplierEntries = suppliers.flatMap((s) => s.ledgerEntries);
  const supplierCredit = supplierEntries.reduce((s, e) => s + e.credit, 0);
  const supplierDebit = supplierEntries.reduce((s, e) => s + e.debit, 0);

  const handleMoneySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    setMoneyError(null);
    try {
      if (tab === "customers" && activeCustomer) {
        await recordReceipt.mutateAsync({
          id: activeCustomer.id,
          amount,
          method,
          notes: notes || undefined,
        });
      } else if (tab === "suppliers" && activeSupplier) {
        await recordPayment.mutateAsync({
          id: activeSupplier.id,
          amount,
          method,
          notes: notes || undefined,
        });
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
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Ledgers &amp; Posted Vouchers
          </h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Running balance statements and posted debit/credit vouchers
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E4E7EC] bg-white p-1">
            <button
              onClick={() => setTab("customers")}
              className={`rounded-md px-4 py-1.5 text-xs font-semibold ${
                tab === "customers" ? "bg-[#14243A] text-white" : "text-[#5F687C]"
              }`}
            >
              Customer Ledgers
            </button>
            <button
              onClick={() => setTab("suppliers")}
              className={`rounded-md px-4 py-1.5 text-xs font-semibold ${
                tab === "suppliers" ? "bg-[#14243A] text-white" : "text-[#5F687C]"
              }`}
            >
              Supplier Ledgers
            </button>
          </div>

          <button
            onClick={() => onNavigate("contacts")}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E7EC] bg-white px-3.5 py-2 text-xs font-semibold text-[#5F687C] hover:bg-[#EFF1F4]"
          >
            <Users className="h-3.5 w-3.5" /> Manage Contacts
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E7EC] bg-white px-3.5 py-2 text-xs font-semibold hover:bg-[#EFF1F4]"
          >
            <Printer className="h-3.5 w-3.5" /> Print
          </button>

          <button
            onClick={() => {
              setMoneyError(null);
              setShowMoneyModal(true);
            }}
            disabled={tab === "customers" ? !activeCustomer : !activeSupplier}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#128A59] disabled:opacity-50"
          >
            <Wallet className="h-3.5 w-3.5" />
            {tab === "customers" ? "Post Receipt Voucher" : "Post Payment Voucher"}
          </button>
        </div>
      </div>

      {/* Dynamic Top KPIs — changes on Customer / Supplier tab switch */}
      {tab === "customers" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <LedgerKpi
            label="Pending Receivables"
            value={formatPKR(customerPending)}
            sub={`${customers.filter((c) => c.balance > 0).length} open customer accounts`}
            accent="text-[#DC3545]"
          />
          <LedgerKpi label="Total Invoiced (Debit)" value={formatPKR(customerDebit)} sub="Posted sales & opening" />
          <LedgerKpi
            label="Total Received (Credit)"
            value={formatPKR(customerCredit)}
            sub="Posted receipt vouchers"
            accent="text-[#16A36A]"
          />
          <LedgerKpi
            label="Posted Vouchers"
            value={String(customerEntries.length)}
            sub="Customer ledger entries"
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <LedgerKpi
            label="Pending Payables"
            value={formatPKR(supplierPending)}
            sub={`${suppliers.filter((s) => s.payable > 0).length} open supplier accounts`}
            accent="text-[#DC3545]"
          />
          <LedgerKpi
            label="Total Purchased (Credit)"
            value={formatPKR(supplierCredit)}
            sub="Posted POs & opening"
          />
          <LedgerKpi
            label="Total Paid (Debit)"
            value={formatPKR(supplierDebit)}
            sub="Posted payment vouchers"
            accent="text-[#16A36A]"
          />
          <LedgerKpi
            label="Posted Vouchers"
            value={String(supplierEntries.length)}
            sub="Supplier ledger entries"
          />
        </div>
      )}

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
                        {c.ledgerEntries.length} vouchers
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
                        {s.ledgerEntries.length} vouchers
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
                Posted Vouchers:{" "}
                {tab === "customers"
                  ? activeCustomer?.name ?? "None"
                  : activeSupplier?.name ?? "None"}
              </h2>
              <p className="text-xs text-[#5F687C]">
                {tab === "customers"
                  ? activeCustomer
                    ? `${activeCustomer.city} · ${activeCustomer.terms}`
                    : "No customer selected"
                  : activeSupplier?.city ?? ""}
              </p>
            </div>
            {(tab === "customers" ? activeCustomer : activeSupplier) && (
              <span className="rounded-full bg-[#FFEEDB] px-3 py-1 font-mono text-xs font-bold text-[#402D0C] tabular">
                Pending:{" "}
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
                  <th className="whitespace-nowrap px-5 py-3">Voucher / Document</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Debit</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Credit</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Running Bal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {(
                  (tab === "customers"
                    ? activeCustomer?.ledgerEntries
                    : activeSupplier?.ledgerEntries) ?? []
                ).map((row) => (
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
                ))}
                {((tab === "customers"
                  ? activeCustomer?.ledgerEntries
                  : activeSupplier?.ledgerEntries) ?? []
                ).length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-sm text-[#5F687C]">
                      No posted vouchers for this account yet.
                    </td>
                  </tr>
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
              ? `Post Receipt Voucher — ${activeCustomer?.name}`
              : `Post Payment Voucher — ${activeSupplier?.name}`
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
              <span className="mb-1 block font-semibold text-[#5F687C]">Channel</span>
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
                  <span className="text-[#5F687C]">Bank / Raast</span>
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
                Post Voucher
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function LedgerKpi({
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
