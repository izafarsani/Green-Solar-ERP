import { useState } from "react";
import { Download, FilePlus2, Printer, Receipt, Search } from "lucide-react";
import { useInvoices } from "../api/erpQueries";
import { RECENT_INVOICES } from "../data/mockData";
import type { RouteId } from "../types/erp";
import { formatPKR } from "../utils/format";

export default function DailySalesPage({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  const [dateTab, setDateTab] = useState("Today");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const invoicesQuery = useInvoices({ status: statusFilter, search });

  const allInvoices = invoicesQuery.data
    ? invoicesQuery.data.map((inv) => ({
        id: inv.id,
        invoiceNo: inv.invoiceNo,
        dateTime: new Date(inv.postedAt).toLocaleString(),
        customer: inv.customerName,
        total: inv.total,
        paid: inv.paid,
        balance: inv.balance,
        profit: inv.profit,
        discount: inv.invoiceDiscount,
        status: inv.status === "PAID" ? "Paid" : inv.status === "PARTIAL" ? "Partial" : "Credit",
      }))
    : RECENT_INVOICES;

  const filtered = invoicesQuery.data
    ? allInvoices
    : RECENT_INVOICES.filter((inv) => {
        if (statusFilter !== "All" && inv.status !== statusFilter) return false;
        if (
          search &&
          !`${inv.invoiceNo} ${inv.customer}`.toLowerCase().includes(search.toLowerCase())
        ) {
          return false;
        }
        return true;
      });

  const totals = allInvoices.reduce(
    (acc, inv) => ({
      sales: acc.sales + inv.total,
      paid: acc.paid + inv.paid,
      balance: acc.balance + inv.balance,
      discount: acc.discount + inv.discount,
      profit: acc.profit + inv.profit,
    }),
    { sales: 0, paid: 0, balance: 0, discount: 0, profit: 0 },
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Daily Sales Register
          </h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Posted invoices, discounts, collections, and per-invoice profit · 25 Dec 2026
          </p>
        </div>
        <div className="flex gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E7EC] bg-white px-4 py-2 text-xs font-semibold text-[#182230] hover:bg-[#EFF1F4]">
            <Download className="h-3.5 w-3.5" /> Export Excel
          </button>
          <button
            onClick={() => onNavigate("pos")}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#128A59]"
          >
            <FilePlus2 className="h-3.5 w-3.5" /> Create Invoice
          </button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <MiniKpi label="Total Sales" value={formatPKR(totals.sales)} />
        <MiniKpi label="Cash & Bank Recd" value={formatPKR(totals.paid)} color="text-[#16A36A]" />
        <MiniKpi label="Credit / Balance" value={formatPKR(totals.balance)} color="text-[#DC3545]" />
        <MiniKpi label="Total Discounts" value={formatPKR(totals.discount)} />
        <MiniKpi label="Est. Daily Profit" value={formatPKR(totals.profit)} color="text-[#16A36A]" />
        <MiniKpi label="Invoices Count" value={String(allInvoices.length)} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-[10px] border border-[#E4E7EC] bg-white p-4">
        <div className="inline-flex max-w-full overflow-x-auto rounded-lg bg-[#F5F7FA] p-1">
          {["Today", "Yesterday", "Last 7 Days", "This Month"].map((t) => (
            <button
              key={t}
              onClick={() => setDateTab(t)}
              className={`whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold ${
                dateTab === t ? "bg-[#14243A] text-white" : "text-[#5F687C]"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#8E9194]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice # or customer..."
            className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] py-1.5 pl-8 pr-3 text-sm outline-none focus:border-[#16A36A] focus:bg-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-[#E4E7EC] bg-white px-3 py-1.5 text-sm font-medium outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Partial">Partial</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase tracking-wider text-[#5F687C]">
            <tr>
              <th className="px-4 py-3">Invoice #</th>
              <th className="px-4 py-3">Date &amp; Time</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3 text-right">Grand Total</th>
              <th className="px-4 py-3 text-right">Paid</th>
              <th className="px-4 py-3 text-right">Balance</th>
              <th className="px-4 py-3 text-right">Profit</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {filtered.map((inv) => (
              <tr key={inv.id} className="hover:bg-[#F5F7FA]/70">
                <td className="px-4 py-3 font-mono text-xs font-semibold text-[#14243A]">
                  {inv.invoiceNo}
                </td>
                <td className="px-4 py-3 text-xs text-[#5F687C]">{inv.dateTime}</td>
                <td className="px-4 py-3 font-medium text-[#182230]">{inv.customer}</td>
                <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular">
                  {formatPKR(inv.total)}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs text-[#16A36A] tabular">
                  {formatPKR(inv.paid)}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs text-[#DC3545] tabular">
                  {inv.balance > 0 ? formatPKR(inv.balance) : "—"}
                </td>
                <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-[#16A36A] tabular">
                  {formatPKR(inv.profit)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      inv.status === "Paid"
                        ? "bg-[#C0FFD7] text-[#003921]"
                        : "bg-[#FFEEDB] text-[#402D0C]"
                    }`}
                  >
                    {inv.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1">
                    <button
                      title="Print A4 invoice"
                      className="rounded-md p-1.5 text-[#5F687C] hover:bg-[#EFF1F4] hover:text-[#14243A]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                    </button>
                    <button
                      title="Print 80mm receipt"
                      className="rounded-md p-1.5 text-[#5F687C] hover:bg-[#EFF1F4] hover:text-[#14243A]"
                    >
                      <Receipt className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MiniKpi({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-3.5">
      <p className="text-[11px] font-medium text-[#5F687C]">{label}</p>
      <p className={`mt-1.5 font-mono text-base font-bold tabular ${color || "text-[#14243A]"}`}>
        {value}
      </p>
    </div>
  );
}
