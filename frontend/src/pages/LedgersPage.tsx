import { useState } from "react";
import { Plus, Printer } from "lucide-react";
import { useCustomers, useSuppliers } from "../api/erpQueries";
import { INITIAL_CUSTOMERS, SUPPLIERS } from "../data/mockData";
import type { CustomerAccount, RouteId } from "../types/erp";
import { formatPKR, formatShortPKR } from "../utils/format";

interface Props {
  customers: CustomerAccount[];
  onNavigate: (r: RouteId) => void;
}

export default function LedgersPage({ customers: fallbackCustomers, onNavigate }: Props) {
  const customersQuery = useCustomers();
  const suppliersQuery = useSuppliers();

  const customers: CustomerAccount[] = customersQuery.data
    ? customersQuery.data.map((c) => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        category: (c.category as CustomerAccount["category"]) || "Solar Installer",
        city: c.city,
        balance: c.balance,
        creditLimit: c.creditLimit,
        terms: c.terms,
        entries: c.ledgerEntries.map((e) => ({
          date: new Date(e.date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          document: e.document,
          debit: e.debit,
          credit: e.credit,
          runningBal: e.runningBal,
        })),
      }))
    : fallbackCustomers;

  const suppliers = suppliersQuery.data
    ? suppliersQuery.data.map((s) => ({
        id: s.id,
        name: s.name,
        phone: s.phone,
        city: s.city,
        payable: s.payable,
        entries: s.ledgerEntries.map((e) => ({
          date: new Date(e.date).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          document: e.document,
          debit: e.debit,
          credit: e.credit,
          runningBal: e.runningBal,
        })),
      }))
    : SUPPLIERS;

  const [tab, setTab] = useState<"customers" | "suppliers">("customers");
  const [selectedId, setSelectedId] = useState(INITIAL_CUSTOMERS[0].id);
  const [selectedSupId, setSelectedSupId] = useState(SUPPLIERS[0].id);

  const activeCustomer = customers.find((c) => c.id === selectedId) ?? customers[0];
  const activeSupplier = suppliers.find((s) => s.id === selectedSupId) ?? suppliers[0];

  const totalReceivable = customers.reduce((s, c) => s + c.balance, 0);
  const totalPayable = suppliers.reduce((s, x) => s + x.payable, 0);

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

        <div className="flex gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E7EC] bg-white px-4 py-2 text-xs font-semibold hover:bg-[#EFF1F4]">
            <Printer className="h-3.5 w-3.5" /> Print Statement
          </button>
          <button
            onClick={() => onNavigate("add-customer")}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#128A59]"
          >
            <Plus className="h-3.5 w-3.5" /> New Customer
          </button>
        </div>
      </div>

      {/* Aging Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-4">
          <p className="text-xs font-medium text-[#5F687C]">0–30 Days (Current)</p>
          <p className="mt-1.5 font-mono text-xl font-bold text-[#14243A] tabular">PKR 890,000</p>
          <p className="text-[11px] text-[#5F687C]">6 active accounts</p>
        </div>
        <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-4">
          <p className="text-xs font-medium text-[#5F687C]">31–60 Days</p>
          <p className="mt-1.5 font-mono text-xl font-bold text-[#F59E0B] tabular">PKR 315,000</p>
          <p className="text-[11px] text-[#5F687C]">2 accounts</p>
        </div>
        <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-4">
          <p className="text-xs font-medium text-[#5F687C]">60+ Days Overdue</p>
          <p className="mt-1.5 font-mono text-xl font-bold text-[#DC3545] tabular">PKR 125,000</p>
          <p className="text-[11px] text-[#5F687C]">1 account</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Account List */}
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
                      activeCustomer?.id === c.id
                        ? "bg-[#14243A] text-white"
                        : "hover:bg-[#F5F7FA]"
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
                      activeSupplier?.id === s.id
                        ? "bg-[#14243A] text-white"
                        : "hover:bg-[#F5F7FA]"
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

        {/* Statement */}
        <section className="min-w-0 rounded-[10px] border border-[#E4E7EC] bg-white lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E7EC] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#14243A]">
                Statement: {tab === "customers" ? activeCustomer.name : activeSupplier.name}
              </h2>
              <p className="text-xs text-[#5F687C]">
                {tab === "customers"
                  ? `${activeCustomer.city} · ${activeCustomer.terms}`
                  : activeSupplier.city}
              </p>
            </div>
            <span className="rounded-full bg-[#FFEEDB] px-3 py-1 font-mono text-xs font-bold text-[#402D0C] tabular">
              Balance:{" "}
              {formatPKR(tab === "customers" ? activeCustomer.balance : activeSupplier.payable)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase text-[#5F687C]">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Document</th>
                  <th className="px-5 py-3 text-right">Debit</th>
                  <th className="px-5 py-3 text-right">Credit</th>
                  <th className="px-5 py-3 text-right">Running Bal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {(tab === "customers" ? activeCustomer.entries : activeSupplier.entries).map(
                  (row, idx) => (
                    <tr key={idx} className="hover:bg-[#F5F7FA]/70">
                      <td className="px-5 py-3 text-xs text-[#5F687C]">{row.date}</td>
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-[#14243A]">
                        {row.document}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs tabular">
                        {row.debit > 0 ? formatPKR(row.debit) : "—"}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-[#16A36A] tabular">
                        {row.credit > 0 ? formatPKR(row.credit) : "—"}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-bold text-[#14243A] tabular">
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
    </div>
  );
}
