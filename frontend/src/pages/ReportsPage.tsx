import { Download, Plus } from "lucide-react";
import { useExpenses, useReportSummary } from "../api/erpQueries";
import { EXPENSES } from "../data/mockData";
import { formatPKR } from "../utils/format";

export default function ReportsPage() {
  const expensesQuery = useExpenses();
  const reportQuery = useReportSummary();
  const r = reportQuery.data;

  const expenseList = expensesQuery.data
    ? expensesQuery.data.map((e) => ({
        id: e.id,
        date: new Date(e.date).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        category: e.category,
        description: e.description,
        method: e.method.replace(/_/g, " "),
        amount: e.amount,
      }))
    : EXPENSES;

  const totalExpenses = expenseList.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Financial Reports &amp; Expenses
          </h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            December 2026 (MTD) · COGS captured per invoice line · Owner &amp; Manager only
          </p>
        </div>
        <div className="flex gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E7EC] bg-white px-4 py-2 text-xs font-semibold hover:bg-[#EFF1F4]">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button className="inline-flex items-center gap-1.5 rounded-full bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#128A59]">
            <Plus className="h-3.5 w-3.5" /> Record Expense
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* P&L Summary */}
        <section className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
          <h2 className="mb-4 text-base font-semibold text-[#14243A]">
            Profit &amp; Loss Summary (Dec 2026)
          </h2>
          <div className="space-y-3 text-sm">
            <Row label="Net Sales (Posted)" value={r ? formatPKR(r.netSales) : "PKR 8,450,000"} bold />
            <Row label="− Cost of Goods Sold (COGS)" value={r ? formatPKR(r.cogs) : "PKR 7,165,500"} muted />
            <div className="border-t border-[#E4E7EC] pt-2">
              <Row
                label={`Gross Profit (${r ? r.grossMargin : 15.2}% margin)`}
                value={r ? formatPKR(r.grossProfit) : "PKR 1,284,500"}
                accent="text-[#16A36A]"
                bold
              />
            </div>
            <Row
              label="− Operating Expenses"
              value={formatPKR(r ? r.operatingExpenses : totalExpenses)}
              muted
            />
            <div className="flex items-center justify-between rounded-lg bg-[#14243A] px-4 py-3 text-white">
              <span className="font-semibold">Net Profit (MTD)</span>
              <span className="font-mono text-lg font-bold tabular text-[#C0FFD7]">
                {r ? formatPKR(r.netProfit) : "PKR 912,000"}
              </span>
            </div>
          </div>
        </section>

        {/* Collections by Method */}
        <section className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
          <h2 className="mb-4 text-base font-semibold text-[#14243A]">Collections by Method</h2>
          <div className="space-y-4">
            <Bar label="Bank Transfer" amount="PKR 4,380,000" pct={61} color="bg-[#14243A]" />
            <Bar label="Counter Cash" amount="PKR 1,920,000" pct={27} color="bg-[#16A36A]" />
            <Bar label="Raast / EasyPaisa" amount="PKR 820,000" pct={12} color="bg-[#43C084]" />
          </div>
        </section>
      </div>

      {/* Expenses Table */}
      <section className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white">
        <div className="border-b border-[#E4E7EC] px-5 py-4">
          <h2 className="text-base font-semibold text-[#14243A]">Operating Expenses (Dec 2026)</h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase text-[#5F687C]">
            <tr>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3">Description</th>
              <th className="px-5 py-3">Method</th>
              <th className="px-5 py-3 text-right">Amount (PKR)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {expenseList.map((e) => (
              <tr key={e.id} className="hover:bg-[#F5F7FA]/70">
                <td className="px-5 py-3 text-xs text-[#5F687C]">{e.date}</td>
                <td className="px-5 py-3 text-xs font-semibold text-[#14243A]">{e.category}</td>
                <td className="px-5 py-3 text-sm text-[#182230]">{e.description}</td>
                <td className="px-5 py-3 text-xs text-[#5F687C]">{e.method}</td>
                <td className="px-5 py-3 text-right font-mono text-xs font-bold text-[#DC3545] tabular">
                  {formatPKR(e.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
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

function Bar({
  label,
  amount,
  pct,
  color,
}: {
  label: string;
  amount: string;
  pct: number;
  color: string;
}) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm">
        <span className="font-medium text-[#182230]">{label}</span>
        <span className="font-mono text-xs font-bold text-[#14243A] tabular">{amount}</span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFF1F4]">
        <div style={{ width: `${pct}%` }} className={`h-full rounded-full ${color}`} />
      </div>
    </div>
  );
}
