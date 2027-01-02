import { useMemo, useState, type FormEvent } from "react";
import { Download, Plus, Search, Trash2 } from "lucide-react";
import {
  useCreateExpense,
  useDeleteExpense,
  useExpenses,
  useReportSummary,
} from "../api/erpQueries";
import Modal from "../components/Modal";
import { downloadCsv } from "../utils/exportCsv";
import { formatPKR } from "../utils/format";

const CATEGORIES = [
  "All",
  "Shop Rent",
  "Salaries",
  "Transport / Bilty",
  "Utilities",
  "Hospitality",
  "Other",
] as const;

export default function ExpensesPage() {
  const expenses = useExpenses().data ?? [];
  const balances = useReportSummary().data?.balances;
  const createExpense = useCreateExpense();
  const deleteExpense = useDeleteExpense();

  const [categoryFilter, setCategoryFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return expenses.filter((e) => {
      if (categoryFilter !== "All" && e.category !== categoryFilter) return false;
      if (
        search &&
        !`${e.description} ${e.category} ${e.method}`.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [expenses, categoryFilter, search]);

  const totalSpent = expenses.reduce((s, e) => s + e.amount, 0);
  const cashSpent = expenses
    .filter((e) => e.method === "CASH")
    .reduce((s, e) => s + e.amount, 0);
  const bankSpent = totalSpent - cashSpent;

  const handleAdd = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    const fd = new FormData(e.currentTarget);
    try {
      await createExpense.mutateAsync({
        category: String(fd.get("category") || "Other"),
        description: String(fd.get("description") || ""),
        method: (String(fd.get("method")) as "CASH" | "BANK_TRANSFER" | "RAAST") || "CASH",
        amount: Number(fd.get("amount") || 0),
      });
      setShowAdd(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Insufficient funds or invalid expense");
    }
  };

  const handleExport = () => {
    downloadCsv(
      "green-solar-expenses.csv",
      ["Date", "Category", "Description", "Method", "Amount"],
      filtered.map((e) => [
        new Date(e.date).toISOString(),
        e.category,
        e.description,
        e.method,
        e.amount,
      ]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Operating Expenses
          </h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Track shop rent, salaries, bilty/freight, utilities, and channel balances
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E7EC] bg-white px-4 py-2 text-xs font-semibold hover:bg-[#EFF1F4]"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            onClick={() => {
              setFormError(null);
              setShowAdd(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#128A59]"
          >
            <Plus className="h-3.5 w-3.5" /> Record Expense
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          label="Total Expenses"
          value={formatPKR(totalSpent)}
          sub={`${expenses.length} recorded entries`}
          accent="text-[#DC3545]"
        />
        <Kpi label="Cash Expenses" value={formatPKR(cashSpent)} sub="Paid from Cash" />
        <Kpi label="Bank / Raast Expenses" value={formatPKR(bankSpent)} sub="Paid from Bank/Raast" />
        <Kpi
          label="Available Balance"
          value={formatPKR(Math.max(0, balances?.totalAvailable ?? 0))}
          sub={`Cash: ${formatPKR(Math.max(0, balances?.cash ?? 0))}`}
          accent="text-[#16A36A]"
        />
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-[10px] border border-[#E4E7EC] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                categoryFilter === cat
                  ? "bg-[#14243A] text-white"
                  : "bg-[#F5F7FA] text-[#5F687C] hover:bg-[#E4E7EC]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#8E9194]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search description, category, or method..."
            className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#16A36A] focus:bg-white"
          />
        </div>
      </div>

      {/* Expenses Table */}
      <section className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase text-[#5F687C]">
            <tr>
              <th className="whitespace-nowrap px-5 py-3">Date</th>
              <th className="whitespace-nowrap px-5 py-3">Category</th>
              <th className="whitespace-nowrap px-5 py-3">Description</th>
              <th className="whitespace-nowrap px-5 py-3">Channel</th>
              <th className="whitespace-nowrap px-5 py-3 text-right">Amount</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {filtered.map((e) => (
              <tr key={e.id} className="hover:bg-[#F5F7FA]/70">
                <td className="whitespace-nowrap px-5 py-3 text-xs text-[#5F687C]">
                  {new Date(e.date).toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-xs font-semibold text-[#14243A]">
                  {e.category}
                </td>
                <td className="px-5 py-3 text-sm text-[#182230]">{e.description}</td>
                <td className="whitespace-nowrap px-5 py-3 text-xs text-[#5F687C]">
                  {e.method.replace(/_/g, " ")}
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-xs font-bold text-[#DC3545] tabular">
                  {formatPKR(e.amount)}
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    onClick={() => deleteExpense.mutate(e.id)}
                    title="Delete expense"
                    className="rounded p-1.5 text-[#8E9194] hover:bg-[#FFDAD6] hover:text-[#DC3545]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#5F687C]">
                  No expenses match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {showAdd && (
        <Modal title="Record Operating Expense" onClose={() => setShowAdd(false)}>
          <form onSubmit={handleAdd} className="space-y-3">
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Category *</span>
              <select
                name="category"
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              >
                {CATEGORIES.filter((c) => c !== "All").map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Description *</span>
              <input
                name="description"
                required
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs">
                <span className="mb-1 block font-semibold text-[#5F687C]">Payment Channel</span>
                <select
                  name="method"
                  className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
                >
                  <option value="CASH">Cash</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="RAAST">Raast</option>
                </select>
              </label>
              <label className="block text-xs">
                <span className="mb-1 block font-semibold text-[#5F687C]">Amount (PKR) *</span>
                <input
                  name="amount"
                  type="number"
                  min={1}
                  required
                  className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 font-mono text-sm"
                />
              </label>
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
                  <span className="text-[#5F687C]">Available Bank / Raast</span>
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
            {formError && (
              <p className="rounded-lg bg-[#FFDAD6] px-3 py-2 text-xs font-medium text-[#93000A]">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-full border border-[#E4E7EC] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createExpense.isPending}
                className="rounded-full bg-[#16A36A] px-5 py-2 text-xs font-semibold text-white"
              >
                Save Expense
              </button>
            </div>
          </form>
        </Modal>
      )}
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
      <p className={`mt-2 whitespace-nowrap font-mono text-xl font-bold tabular ${accent || "text-[#14243A]"}`}>
        {value}
      </p>
      <p className="mt-1 text-[11px] text-[#5F687C]">{sub}</p>
    </div>
  );
}
