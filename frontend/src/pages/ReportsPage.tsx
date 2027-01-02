import { useState, type FormEvent } from "react";
import { Download, Plus, Trash2 } from "lucide-react";
import {
  useCreateExpense,
  useDeleteExpense,
  useExpenses,
  useReportSummary,
} from "../api/erpQueries";
import Modal from "../components/Modal";
import { downloadCsv } from "../utils/exportCsv";
import { formatPKR } from "../utils/format";

export default function ReportsPage() {
  const expenses = useExpenses().data ?? [];
  const report = useReportSummary().data;
  const createExpense = useCreateExpense();
  const deleteExpense = useDeleteExpense();

  const [showAdd, setShowAdd] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const totalCollected = (report?.collectionsByMethod ?? []).reduce((s, x) => s + x.amount, 0);

  const handleAdd = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    const fd = new FormData(e.currentTarget);
    try {
      await createExpense.mutateAsync({
        category: String(fd.get("category") || "General"),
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
      expenses.map((e) => [new Date(e.date).toISOString(), e.category, e.description, e.method, e.amount]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Financial Reports &amp; Expenses
          </h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Live P&amp;L and operating expenses from PostgreSQL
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

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
          <h2 className="mb-4 text-base font-semibold text-[#14243A]">Profit &amp; Loss Summary</h2>
          <div className="space-y-3 text-sm">
            <Row label="Net Sales (Posted)" value={formatPKR(report?.netSales ?? 0)} bold />
            <Row label="− Cost of Goods Sold (COGS)" value={formatPKR(report?.cogs ?? 0)} muted />
            <div className="border-t border-[#E4E7EC] pt-2">
              <Row
                label={`Gross Profit (${report?.grossMargin ?? 0}% margin)`}
                value={formatPKR(report?.grossProfit ?? 0)}
                accent="text-[#16A36A]"
                bold
              />
            </div>
            <Row
              label="− Operating Expenses"
              value={formatPKR(report?.operatingExpenses ?? 0)}
              muted
            />
            <div className="flex items-center justify-between rounded-lg bg-[#14243A] px-4 py-3 text-white">
              <span className="font-semibold">Net Profit</span>
              <span className="font-mono text-lg font-bold tabular text-[#C0FFD7]">
                {formatPKR(report?.netProfit ?? 0)}
              </span>
            </div>
          </div>
        </section>

        <section className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
          <h2 className="mb-4 text-base font-semibold text-[#14243A]">Collections by Method</h2>
          <div className="space-y-4">
            {(report?.collectionsByMethod ?? []).map((row) => {
              const pct = totalCollected > 0 ? Math.round((row.amount / totalCollected) * 100) : 0;
              return (
                <div key={row.method}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="font-medium text-[#182230]">
                      {row.method.replace(/_/g, " ")}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#14243A] tabular">
                      {formatPKR(row.amount)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFF1F4]">
                    <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-[#16A36A]" />
                  </div>
                </div>
              );
            })}
            {(report?.collectionsByMethod ?? []).length === 0 && (
              <p className="text-sm text-[#5F687C]">No invoice collections yet.</p>
            )}
          </div>
        </section>
      </div>

      <section className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white">
        <div className="border-b border-[#E4E7EC] px-5 py-4">
          <h2 className="text-base font-semibold text-[#14243A]">Operating Expenses</h2>
        </div>
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase text-[#5F687C]">
            <tr>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3">Description</th>
              <th className="px-5 py-3">Method</th>
              <th className="px-5 py-3 text-right">Amount</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {expenses.map((e) => (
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
                    className="rounded p-1.5 text-[#8E9194] hover:bg-[#FFDAD6] hover:text-[#DC3545]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
            {expenses.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-sm text-[#5F687C]">
                  No expenses recorded yet.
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
                <option>Shop Rent</option>
                <option>Salaries</option>
                <option>Transport / Bilty</option>
                <option>Utilities</option>
                <option>Hospitality</option>
                <option>Other</option>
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
                <span className="mb-1 block font-semibold text-[#5F687C]">Method</span>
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
            {report?.balances && (
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#F5F7FA] p-2.5 text-xs">
                <div>
                  <span className="text-[#5F687C]">Available Cash</span>
                  <p className={`font-mono font-bold tabular ${report.balances.cash <= 0 ? "text-[#DC3545]" : "text-[#16A36A]"}`}>
                    {formatPKR(Math.max(0, report.balances.cash))}
                  </p>
                </div>
                <div>
                  <span className="text-[#5F687C]">Available Bank / Raast</span>
                  <p className={`font-mono font-bold tabular ${report.balances.bankRaast <= 0 ? "text-[#DC3545]" : "text-[#16A36A]"}`}>
                    {formatPKR(Math.max(0, report.balances.bankRaast))}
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

function Row({
  label,
  value,
  bold,
  muted,
  accent,
}: {
  label: string;
  value: string;
  bold?: boolean;
  muted?: boolean;
  accent?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className={muted ? "text-[#5F687C]" : "text-[#182230]"}>{label}</span>
      <span
        className={`shrink-0 whitespace-nowrap font-mono tabular ${bold ? "font-bold" : "font-medium"} ${
          accent || (muted ? "text-[#5F687C]" : "text-[#14243A]")
        }`}
      >
        {value}
      </span>
    </div>
  );
}
