import { useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  FilePlus2,
  FileText,
  PackagePlus,
  TrendingUp,
} from "lucide-react";
import { useDashboard } from "../api/erpQueries";
import { PRODUCTS, RECENT_INVOICES, TREND_7_DAYS } from "../data/mockData";
import type { RouteId } from "../types/erp";
import { formatPKR } from "../utils/format";

interface Props {
  onNavigate: (route: RouteId) => void;
}

const DATE_RANGES = ["Today", "Last 7 Days", "This Month", "Prev Month"] as const;

export default function DashboardPage({ onNavigate }: Props) {
  const [range, setRange] = useState<(typeof DATE_RANGES)[number]>("This Month");
  const [viewRole, setViewRole] = useState("Owner");
  const dashboardQuery = useDashboard();
  const d = dashboardQuery.data?.data;

  const lowStock = d
    ? d.lowStockItems.map((p) => ({
        id: p.id,
        name: p.name,
        stock: p.stock,
        minStock: p.minStock,
        unit: p.unit,
      }))
    : PRODUCTS.filter((p) => p.stock <= p.minStock);

  const recentInvoices = d
    ? d.recentInvoices.map((inv) => ({
        id: inv.id,
        invoiceNo: inv.invoiceNo,
        customer: inv.customerName,
        itemsSummary: inv.itemsSummary,
        total: inv.total,
        paid: inv.paid,
        balance: inv.balance,
        status: inv.status === "PAID" ? "Paid" : inv.status === "PARTIAL" ? "Partial" : "Credit",
      }))
    : RECENT_INVOICES;

  const maxTrend = Math.max(...TREND_7_DAYS.map((x) => x.sales));

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Operations &amp; Financial Overview
          </h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Posted records only · 25 Dec 2026 · Tax disabled by default
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E4E7EC] bg-white p-1">
            {DATE_RANGES.map((item) => (
              <button
                key={item}
                onClick={() => setRange(item)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  range === item
                    ? "bg-[#14243A] text-white"
                    : "text-[#5F687C] hover:text-[#182230]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <select
            value={viewRole}
            onChange={(e) => setViewRole(e.target.value)}
            className="rounded-lg border border-[#E4E7EC] bg-white px-3 py-1.5 text-xs font-semibold text-[#182230] outline-none"
          >
            <option value="Owner">View as: Owner</option>
            <option value="Manager">View as: Manager</option>
            <option value="Cashier">View as: Cashier</option>
          </select>

          <button
            onClick={() => onNavigate("pos")}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#128A59]"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            New Invoice
          </button>
        </div>
      </div>

      {/* Hero KPI Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-[10px] border border-[#14243A] bg-[#14243A] p-5 text-white">
          <div className="flex items-center justify-between gap-2">
            <span className="whitespace-nowrap text-xs font-medium text-[#B7C7E4]">
              Today's Sales (Posted)
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#16A36A]/25 px-2 py-0.5 text-[11px] font-semibold text-[#C0FFD7]">
              <TrendingUp className="h-3 w-3" /> +14.2%
            </span>
          </div>
          <p className="mt-3 whitespace-nowrap font-mono text-2xl font-bold tracking-tight tabular xl:text-3xl">
            {d ? formatPKR(d.todaySales) : "PKR 642,000"}
          </p>
          <p className="mt-1.5 text-xs text-[#B7C7E4]">
            {d
              ? `${d.todayInvoiceCount} posted invoices today${dashboardQuery.data?.cached ? " · Redis" : " · Live DB"}`
              : "vs yesterday · 5 posted invoices today"}
          </p>
        </div>

        <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
          <span className="whitespace-nowrap text-xs font-medium text-[#5F687C]">
            Month-to-Date Sales
          </span>
          <p className="mt-3 whitespace-nowrap font-mono text-2xl font-bold text-[#14243A] tabular">
            {d ? formatPKR(d.mtdSales) : "PKR 8,450,000"}
          </p>
          <p className="mt-1.5 text-xs text-[#5F687C]">
            {d ? `${d.mtdInvoiceCount} posted invoices` : "38 posted invoices · December 2026"}
          </p>
        </div>

        <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
          <span className="whitespace-nowrap text-xs font-medium text-[#5F687C]">
            Stock Value (On Hand)
          </span>
          <p className="mt-3 whitespace-nowrap font-mono text-2xl font-bold text-[#14243A] tabular">
            {d ? formatPKR(d.stockValue) : "PKR 14,680,000"}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold">
            <button
              onClick={() => onNavigate("quotations")}
              className="inline-flex items-center gap-1 whitespace-nowrap text-[#16A36A] hover:underline"
            >
              <FileText className="h-3.5 w-3.5" /> New Quotation
            </button>
            <button
              onClick={() => onNavigate("purchases")}
              className="inline-flex items-center gap-1 whitespace-nowrap text-[#14243A] hover:underline"
            >
              <PackagePlus className="h-3.5 w-3.5" /> Receive Stock
            </button>
          </div>
        </div>
      </div>

      {/* 2x2 Financial Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Collected Payments"
          value={d ? formatPKR(d.mtdCollected) : "PKR 7,120,000"}
          note={d ? `${d.collectionRate}% collection rate` : "84.3% collection rate"}
          linkText="Breakdown"
          onClick={() => onNavigate("reports")}
        />
        <MetricCard
          label="Customer Receivables"
          value={d ? formatPKR(d.receivables) : "PKR 1,330,000"}
          note={d ? `${d.openAccountsCount} open accounts` : "9 open accounts"}
          linkText="View Aging"
          onClick={() => onNavigate("ledgers")}
        />
        <MetricCard
          label="Gross Profit (MTD)"
          value={d ? formatPKR(d.grossProfit) : "PKR 1,284,500"}
          note={d ? `${d.grossMargin}% margin · Net Sales − COGS` : "15.2% margin · Net Sales − COGS"}
        />
        <MetricCard
          label="Net Profit (MTD)"
          value={d ? formatPKR(d.netProfit) : "PKR 912,000"}
          note={d ? `After ${formatPKR(d.mtdExpenses)} expenses` : "After PKR 372,500 expenses"}
          linkText="P&L"
          onClick={() => onNavigate("reports")}
        />
      </div>

      {/* Chart + Action Required */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Grouped Bar Chart */}
        <section className="min-w-0 rounded-[10px] border border-[#E4E7EC] bg-white p-5 lg:col-span-2">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#14243A]">
                Sales &amp; Collection Trend (Last 7 Days)
              </h2>
              <p className="text-xs text-[#5F687C]">Amounts in PKR thousands (k)</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-[#5F687C]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#14243A]" /> Posted Sales
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#16A36A]" /> Collected
              </span>
            </div>
          </div>

          <div className="flex h-60 items-end justify-between gap-1.5 border-b border-[#E4E7EC] px-1 pb-2 sm:gap-3 sm:px-2">
            {TREND_7_DAYS.map((point) => (
              <div key={point.day} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                <div className="flex h-48 w-full items-end justify-center gap-1 sm:gap-1.5">
                  <div
                    title={`Sales: PKR ${point.sales}k`}
                    style={{ height: `${(point.sales / maxTrend) * 100}%` }}
                    className="w-2.5 rounded-t bg-[#14243A] transition-all sm:w-5"
                  />
                  <div
                    title={`Collected: PKR ${point.collected}k`}
                    style={{ height: `${(point.collected / maxTrend) * 100}%` }}
                    className="w-2.5 rounded-t bg-[#16A36A] transition-all sm:w-5"
                  />
                </div>
                <span className="text-[10px] font-medium text-[#5F687C] sm:text-[11px]">{point.day}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Action Required */}
        <section className="flex flex-col rounded-[10px] border border-[#E4E7EC] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#14243A]">Action Required</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEEDB] px-2.5 py-0.5 text-[11px] font-semibold text-[#402D0C]">
              <AlertTriangle className="h-3 w-3" /> {lowStock.length} Low Stock
            </span>
          </div>

          <div className="space-y-2.5">
            {lowStock.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#182230]">{item.name}</p>
                  <p className="text-[11px] text-[#5F687C] tabular">
                    {item.stock} / {item.minStock} {item.unit} remaining
                  </p>
                </div>
                <button
                  onClick={() => onNavigate("purchases")}
                  className="shrink-0 rounded-md border border-[#14243A]/20 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#14243A] hover:bg-[#14243A] hover:text-white"
                >
                  Reorder
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-[#E4E7EC] bg-[#FFF8F6] p-3.5">
            <p className="text-xs font-medium text-[#5F687C]">Supplier Payables Due</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#DC3545] tabular">
              {d ? formatPKR(d.payables) : "PKR 890,000"}
            </p>
            <p className="text-[11px] text-[#5F687C]">
              {d ? `${d.supplierWithPayableCount} suppliers` : "3 suppliers · MTD purchases 6.21M"}
            </p>
            <div className="mt-2.5 flex items-center justify-between text-xs font-semibold">
              <button
                onClick={() => onNavigate("ledgers")}
                className="text-[#14243A] hover:underline"
              >
                Open Supplier Ledger
              </button>
              <button
                onClick={() => onNavigate("inventory")}
                className="text-[#16A36A] hover:underline"
              >
                All SKUs
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Recent Posted Invoices */}
      <section className="min-w-0 rounded-[10px] border border-[#E4E7EC] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E7EC] px-5 py-4">
          <h2 className="text-base font-semibold text-[#14243A]">Recent Posted Invoices</h2>
          <button
            onClick={() => onNavigate("pos")}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-[#16A36A] hover:underline"
          >
            Open POS Counter <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase tracking-wider text-[#5F687C]">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">Invoice #</th>
                <th className="whitespace-nowrap px-5 py-3">Customer</th>
                <th className="whitespace-nowrap px-5 py-3">Items Summary</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Total (PKR)</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Paid</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Balance</th>
                <th className="whitespace-nowrap px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC]">
              {recentInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-[#F5F7FA]/70">
                  <td className="whitespace-nowrap px-5 py-3 font-mono text-xs font-semibold text-[#14243A]">
                    {inv.invoiceNo}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 font-medium text-[#182230]">
                    {inv.customer}
                  </td>
                  <td className="px-5 py-3 text-xs text-[#5F687C]">{inv.itemsSummary}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-xs font-semibold tabular">
                    {formatPKR(inv.total)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-xs text-[#16A36A] tabular">
                    {formatPKR(inv.paid)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-xs text-[#DC3545] tabular">
                    {inv.balance > 0 ? formatPKR(inv.balance) : "—"}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3">
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        inv.status === "Paid"
                          ? "bg-[#C0FFD7] text-[#003921]"
                          : "bg-[#FFEEDB] text-[#402D0C]"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  note,
  linkText,
  onClick,
}: {
  label: string;
  value: string;
  note: string;
  linkText?: string;
  onClick?: () => void;
}) {
  return (
    <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#5F687C]">{label}</span>
        {linkText && onClick && (
          <button
            onClick={onClick}
            className="text-[11px] font-semibold text-[#16A36A] hover:underline"
          >
            {linkText}
          </button>
        )}
      </div>
      <p className="mt-2 font-mono text-xl font-bold text-[#14243A] tabular">{value}</p>
      <p className="mt-1 text-[11px] text-[#5F687C]">{note}</p>
    </div>
  );
}
