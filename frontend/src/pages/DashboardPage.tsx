import {
  AlertTriangle,
  ArrowUpRight,
  FilePlus2,
  FileText,
  PackagePlus,
  TrendingUp,
} from "lucide-react";
import { useDashboard } from "../api/erpQueries";
import type { RouteId } from "../types/erp";
import { formatPKR } from "../utils/format";

interface Props {
  onNavigate: (route: RouteId) => void;
}

export default function DashboardPage({ onNavigate }: Props) {
  const dashboardQuery = useDashboard();
  const d = dashboardQuery.data?.data;

  if (dashboardQuery.isLoading) {
    return (
      <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-10 text-center text-sm text-[#5F687C]">
        Loading dashboard from PostgreSQL...
      </div>
    );
  }

  if (dashboardQuery.isError || !d) {
    return (
      <div className="rounded-[10px] border border-[#DC3545]/30 bg-[#FFDAD6]/40 p-6 text-sm text-[#93000A]">
        Failed to load dashboard data. Please ensure the backend API and PostgreSQL are running.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Operations &amp; Financial Overview
          </h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Posted records only · Live from PostgreSQL
            {dashboardQuery.data?.cached ? " · Served via Upstash Redis" : ""}
          </p>
        </div>

        <button
          onClick={() => onNavigate("pos")}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#128A59]"
        >
          <FilePlus2 className="h-3.5 w-3.5" />
          New Invoice
        </button>
      </div>

      {/* Hero KPI Row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-[10px] border border-[#14243A] bg-[#14243A] p-5 text-white">
          <div className="flex items-center justify-between gap-2">
            <span className="whitespace-nowrap text-xs font-medium text-[#B7C7E4]">
              Today's Sales (Posted)
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#16A36A]/25 px-2 py-0.5 text-[11px] font-semibold text-[#C0FFD7]">
              <TrendingUp className="h-3 w-3" /> Live
            </span>
          </div>
          <p className="mt-3 whitespace-nowrap font-mono text-2xl font-bold tracking-tight tabular xl:text-3xl">
            {formatPKR(d.todaySales)}
          </p>
          <p className="mt-1.5 text-xs text-[#B7C7E4]">{d.todayInvoiceCount} posted invoices today</p>
        </div>

        <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
          <span className="whitespace-nowrap text-xs font-medium text-[#5F687C]">
            Month-to-Date Sales
          </span>
          <p className="mt-3 whitespace-nowrap font-mono text-2xl font-bold text-[#14243A] tabular">
            {formatPKR(d.mtdSales)}
          </p>
          <p className="mt-1.5 text-xs text-[#5F687C]">{d.mtdInvoiceCount} posted invoices</p>
        </div>

        <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-5">
          <span className="whitespace-nowrap text-xs font-medium text-[#5F687C]">
            Stock Value (On Hand)
          </span>
          <p className="mt-3 whitespace-nowrap font-mono text-2xl font-bold text-[#14243A] tabular">
            {formatPKR(d.stockValue)}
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
          value={formatPKR(d.mtdCollected)}
          note={`${d.collectionRate}% collection rate`}
          linkText="Breakdown"
          onClick={() => onNavigate("reports")}
        />
        <MetricCard
          label="Customer Receivables"
          value={formatPKR(d.receivables)}
          note={`${d.openAccountsCount} open accounts`}
          linkText="View Aging"
          onClick={() => onNavigate("ledgers")}
        />
        <MetricCard
          label="Gross Profit (MTD)"
          value={formatPKR(d.grossProfit)}
          note={`${d.grossMargin}% margin · Net Sales − COGS`}
        />
        <MetricCard
          label="Net Profit (MTD)"
          value={formatPKR(d.netProfit)}
          note={`After ${formatPKR(d.mtdExpenses)} expenses`}
          linkText="P&L"
          onClick={() => onNavigate("reports")}
        />
      </div>

      {/* Action Required & Low Stock */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="min-w-0 rounded-[10px] border border-[#E4E7EC] bg-white lg:col-span-2">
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
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase tracking-wider text-[#5F687C]">
                <tr>
                  <th className="whitespace-nowrap px-5 py-3">Invoice #</th>
                  <th className="whitespace-nowrap px-5 py-3">Customer</th>
                  <th className="whitespace-nowrap px-5 py-3">Items</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Total</th>
                  <th className="whitespace-nowrap px-5 py-3 text-right">Balance</th>
                  <th className="whitespace-nowrap px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {d.recentInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-[#F5F7FA]/70">
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs font-semibold text-[#14243A]">
                      {inv.invoiceNo}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-medium text-[#182230]">
                      {inv.customerName}
                    </td>
                    <td className="px-5 py-3 text-xs text-[#5F687C]">{inv.itemsSummary}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-xs font-semibold tabular">
                      {formatPKR(inv.total)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-xs text-[#DC3545] tabular">
                      {inv.balance > 0 ? formatPKR(inv.balance) : "—"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          inv.status === "PAID"
                            ? "bg-[#C0FFD7] text-[#003921]"
                            : "bg-[#FFEEDB] text-[#402D0C]"
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {d.recentInvoices.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-sm text-[#5F687C]">
                      No posted invoices yet. Create your first invoice from the POS counter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="flex flex-col rounded-[10px] border border-[#E4E7EC] bg-white p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#14243A]">Action Required</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEEDB] px-2.5 py-0.5 text-[11px] font-semibold text-[#402D0C]">
              <AlertTriangle className="h-3 w-3" /> {d.lowStockItems.length} Low Stock
            </span>
          </div>

          <div className="space-y-2.5">
            {d.lowStockItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2.5"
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
            {d.lowStockItems.length === 0 && (
              <p className="text-xs text-[#5F687C]">All active SKUs are above minimum stock.</p>
            )}
          </div>

          <div className="mt-4 rounded-lg border border-[#E4E7EC] bg-[#FFF8F6] p-3.5">
            <p className="text-xs font-medium text-[#5F687C]">Supplier Payables Due</p>
            <p className="mt-1 font-mono text-lg font-bold text-[#DC3545] tabular">
              {formatPKR(d.payables)}
            </p>
            <p className="text-[11px] text-[#5F687C]">
              {d.supplierWithPayableCount} suppliers with open balance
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
                All {d.totalSkus} SKUs
              </button>
            </div>
          </div>
        </section>
      </div>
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
      <p className="mt-2 whitespace-nowrap font-mono text-xl font-bold text-[#14243A] tabular">
        {value}
      </p>
      <p className="mt-1 text-[11px] text-[#5F687C]">{note}</p>
    </div>
  );
}
