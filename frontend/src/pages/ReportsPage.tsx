import { ArrowUpRight, Download, Printer } from "lucide-react";
import { useReportSummary } from "../api/erpQueries";
import type { RouteId } from "../types/erp";
import { downloadCsv } from "../utils/exportCsv";
import { formatPKR } from "../utils/format";

export default function ReportsPage({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  const report = useReportSummary().data;
  const balances = report?.balances;

  const totalCollected = (report?.collectionsByMethod ?? []).reduce((s, x) => s + x.amount, 0);

  const handleExport = () => {
    if (!report) return;
    downloadCsv(
      "green-solar-pnl-report.csv",
      ["Metric", "Amount (PKR)"],
      [
        ["Net Sales", report.netSales],
        ["Cost of Goods Sold (COGS)", report.cogs],
        ["Gross Profit", report.grossProfit],
        ["Operating Expenses", report.operatingExpenses],
        ["Net Profit", report.netProfit],
        ["Available Cash", balances?.cash ?? 0],
        ["Available Bank / Raast", balances?.bankRaast ?? 0],
      ],
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">Financial Reports</h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Live Profit &amp; Loss, channel balances, and collections breakdown
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E7EC] bg-white px-4 py-2 text-xs font-semibold hover:bg-[#EFF1F4]"
          >
            <Printer className="h-3.5 w-3.5" /> Print Report
          </button>
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#128A59]"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* Live Channel Balances */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-[10px] border border-[#14243A] bg-[#14243A] p-5 text-white">
          <p className="text-xs font-medium text-[#B7C7E4]">Total Available Funds</p>
          <p className="mt-2 whitespace-nowrap font-mono text-2xl font-bold tabular text-[#C0FFD7]">
            {formatPKR(Math.max(0, balances?.totalAvailable ?? 0))}
          </p>
          <p className="mt-1 text-[11px] text-[#B7C7E4]">Combined Cash + Bank / Raast</p>
        </div>
        <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
          <p className="text-xs font-medium text-[#5F687C]">Available Cash</p>
          <p className="mt-2 whitespace-nowrap font-mono text-2xl font-bold tabular text-[#14243A]">
            {formatPKR(Math.max(0, balances?.cash ?? 0))}
          </p>
          <p className="mt-1 text-[11px] text-[#5F687C]">Counter cash drawer</p>
        </div>
        <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
          <p className="text-xs font-medium text-[#5F687C]">Available Bank / Raast</p>
          <p className="mt-2 whitespace-nowrap font-mono text-2xl font-bold tabular text-[#14243A]">
            {formatPKR(Math.max(0, balances?.bankRaast ?? 0))}
          </p>
          <p className="mt-1 text-[11px] text-[#5F687C]">Digital &amp; bank accounts</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#14243A]">Profit &amp; Loss Summary</h2>
            <button
              onClick={() => onNavigate("expenses")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A36A] hover:underline"
            >
              Manage Expenses <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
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
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-[#16A36A]"
                    />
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
