import { useMemo, useState, type FormEvent } from "react";
import { BookOpen, Plus, Search, Wallet } from "lucide-react";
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

export default function ContactsPage({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  const customers = useCustomers().data ?? [];
  const suppliers = useSuppliers().data ?? [];
  const balances = useReportSummary().data?.balances;
  const createSupplier = useCreateSupplier();
  const recordReceipt = useRecordCustomerReceipt();
  const recordPayment = useRecordSupplierPayment();

  const [tab, setTab] = useState<"customers" | "suppliers">("customers");
  const [search, setSearch] = useState("");
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [supplierError, setSupplierError] = useState<string | null>(null);
  const [moneyTarget, setMoneyTarget] = useState<{ id: string; name: string } | null>(null);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState("Bank / Raast");
  const [notes, setNotes] = useState("");
  const [moneyError, setMoneyError] = useState<string | null>(null);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      `${c.name} ${c.phone} ${c.city} ${c.category}`.toLowerCase().includes(q),
    );
  }, [customers, search]);

  const filteredSuppliers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter((s) => `${s.name} ${s.phone} ${s.city}`.toLowerCase().includes(q));
  }, [suppliers, search]);

  const customerStats = {
    count: customers.length,
    pending: customers.reduce((s, c) => s + Math.max(0, c.balance), 0),
    openCount: customers.filter((c) => c.balance > 0).length,
    totalCreditLimit: customers.reduce((s, c) => s + c.creditLimit, 0),
  };

  const supplierStats = {
    count: suppliers.length,
    pending: suppliers.reduce((s, x) => s + Math.max(0, x.payable), 0),
    openCount: suppliers.filter((x) => x.payable > 0).length,
    settledCount: suppliers.filter((x) => x.payable <= 0).length,
  };

  const handleCreateSupplier = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSupplierError(null);
    const fd = new FormData(e.currentTarget);
    try {
      await createSupplier.mutateAsync({
        name: String(fd.get("name") || "").trim(),
        phone: String(fd.get("phone") || "").trim(),
        city: String(fd.get("city") || "Lahore").trim(),
        address: String(fd.get("address") || "").trim() || undefined,
        payable: Number(fd.get("payable") || 0),
      });
      setShowSupplierModal(false);
    } catch (err) {
      setSupplierError(err instanceof Error ? err.message : "Failed to add supplier");
    }
  };

  const handleMoneySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!moneyTarget || amount <= 0) return;
    setMoneyError(null);
    try {
      if (tab === "customers") {
        await recordReceipt.mutateAsync({
          id: moneyTarget.id,
          amount,
          method,
          notes: notes || undefined,
        });
      } else {
        await recordPayment.mutateAsync({
          id: moneyTarget.id,
          amount,
          method,
          notes: notes || undefined,
        });
      }
      setMoneyTarget(null);
      setAmount(0);
      setNotes("");
    } catch (err) {
      setMoneyError(err instanceof Error ? err.message : "Operation failed");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Customers &amp; Suppliers
          </h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Manage customer &amp; supplier accounts, pending balances, and credit terms
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E4E7EC] bg-white p-1">
            <button
              onClick={() => {
                setTab("customers");
                setSearch("");
              }}
              className={`rounded-md px-4 py-1.5 text-xs font-semibold ${
                tab === "customers" ? "bg-[#14243A] text-white" : "text-[#5F687C]"
              }`}
            >
              Customers ({formatShortPKR(customerStats.pending)})
            </button>
            <button
              onClick={() => {
                setTab("suppliers");
                setSearch("");
              }}
              className={`rounded-md px-4 py-1.5 text-xs font-semibold ${
                tab === "suppliers" ? "bg-[#14243A] text-white" : "text-[#5F687C]"
              }`}
            >
              Suppliers ({formatShortPKR(supplierStats.pending)})
            </button>
          </div>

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

      {/* Dynamic KPI Summary Row (changes when switching tab) */}
      {tab === "customers" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard label="Total Customers" value={String(customerStats.count)} sub="Active accounts" />
          <SummaryCard
            label="Pending Receivables"
            value={formatPKR(customerStats.pending)}
            sub="Total due from customers"
            accent="text-[#DC3545]"
          />
          <SummaryCard
            label="Pending Accounts"
            value={String(customerStats.openCount)}
            sub="Customers with open balance"
            accent="text-[#F59E0B]"
          />
          <SummaryCard
            label="Total Credit Limit"
            value={formatPKR(customerStats.totalCreditLimit)}
            sub="Combined allowed credit"
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard label="Total Suppliers" value={String(supplierStats.count)} sub="Registered vendors" />
          <SummaryCard
            label="Pending Payables"
            value={formatPKR(supplierStats.pending)}
            sub="Total owed to suppliers"
            accent="text-[#DC3545]"
          />
          <SummaryCard
            label="Pending Suppliers"
            value={String(supplierStats.openCount)}
            sub="Suppliers with open balance"
            accent="text-[#F59E0B]"
          />
          <SummaryCard
            label="Settled / Zero Balance"
            value={String(supplierStats.settledCount)}
            sub="No pending payable"
            accent="text-[#16A36A]"
          />
        </div>
      )}

      {/* Search */}
      <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#8E9194]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              tab === "customers"
                ? "Search customer name, phone, city, or category..."
                : "Search supplier name, phone, or city..."
            }
            className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#16A36A] focus:bg-white"
          />
        </div>
      </div>

      {/* Directory Table */}
      <div className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white">
        {tab === "customers" ? (
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase tracking-wider text-[#5F687C]">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">Customer</th>
                <th className="whitespace-nowrap px-5 py-3">Category</th>
                <th className="whitespace-nowrap px-5 py-3">City</th>
                <th className="whitespace-nowrap px-5 py-3">Terms</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Credit Limit</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Pending Amount</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {filteredCustomers.map((c) => (
                <tr key={c.id} className="hover:bg-[#F5F7FA]/70">
                  <td className="px-5 py-3">
                    <p className="font-semibold text-[#182230]">{c.name}</p>
                    <p className="font-mono text-xs text-[#5F687C]">{c.phone}</p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-xs text-[#5F687C]">{c.category}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-xs text-[#5F687C]">{c.city}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-xs text-[#5F687C]">{c.terms}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-xs text-[#5F687C] tabular">
                    {formatPKR(c.creditLimit)}
                  </td>
                  <td
                    className={`whitespace-nowrap px-5 py-3 text-right font-mono text-xs font-bold tabular ${
                      c.balance > 0 ? "text-[#DC3545]" : "text-[#16A36A]"
                    }`}
                  >
                    {formatPKR(c.balance)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        onClick={() => {
                          setMoneyError(null);
                          setMoneyTarget({ id: c.id, name: c.name });
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-[#14243A]/20 px-2.5 py-1 text-[11px] font-semibold text-[#14243A] hover:bg-[#14243A] hover:text-white"
                      >
                        <Wallet className="h-3 w-3" /> Receipt
                      </button>
                      <button
                        onClick={() => onNavigate("ledgers")}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E4E7EC] px-2.5 py-1 text-[11px] font-semibold text-[#5F687C] hover:bg-[#EFF1F4]"
                      >
                        <BookOpen className="h-3 w-3" /> Ledger
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredCustomers.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#5F687C]">
                    No customers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase tracking-wider text-[#5F687C]">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">Supplier</th>
                <th className="whitespace-nowrap px-5 py-3">Phone</th>
                <th className="whitespace-nowrap px-5 py-3">City</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Pending Payable</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {filteredSuppliers.map((s) => (
                <tr key={s.id} className="hover:bg-[#F5F7FA]/70">
                  <td className="px-5 py-3 font-semibold text-[#182230]">{s.name}</td>
                  <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-[#5F687C]">
                    {s.phone}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-xs text-[#5F687C]">{s.city}</td>
                  <td
                    className={`whitespace-nowrap px-5 py-3 text-right font-mono text-xs font-bold tabular ${
                      s.payable > 0 ? "text-[#DC3545]" : "text-[#16A36A]"
                    }`}
                  >
                    {formatPKR(s.payable)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        onClick={() => {
                          setMoneyError(null);
                          setMoneyTarget({ id: s.id, name: s.name });
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-[#14243A]/20 px-2.5 py-1 text-[11px] font-semibold text-[#14243A] hover:bg-[#14243A] hover:text-white"
                      >
                        <Wallet className="h-3 w-3" /> Pay
                      </button>
                      <button
                        onClick={() => onNavigate("ledgers")}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E4E7EC] px-2.5 py-1 text-[11px] font-semibold text-[#5F687C] hover:bg-[#EFF1F4]"
                      >
                        <BookOpen className="h-3 w-3" /> Ledger
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredSuppliers.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-[#5F687C]">
                    No suppliers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Supplier Modal */}
      {showSupplierModal && (
        <Modal title="Add New Supplier" onClose={() => setShowSupplierModal(false)}>
          <form onSubmit={handleCreateSupplier} className="space-y-3">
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
              <span className="mb-1 block font-semibold text-[#5F687C]">Address</span>
              <input
                name="address"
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

      {/* Receipt / Payment Modal */}
      {moneyTarget && (
        <Modal
          title={
            tab === "customers"
              ? `Record Receipt — ${moneyTarget.name}`
              : `Record Payment — ${moneyTarget.name}`
          }
          onClose={() => setMoneyTarget(null)}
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
                onClick={() => setMoneyTarget(null)}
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
    </div>
  );
}

function SummaryCard({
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
