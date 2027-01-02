import { useState, type FormEvent } from "react";
import { useCreateCustomer, useCustomers } from "../api/erpQueries";
import type { RouteId } from "../types/erp";
import { formatPKR } from "../utils/format";

export default function AddCustomerPage({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  const customers = useCustomers().data ?? [];
  const createCustomer = useCreateCustomer();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [category, setCategory] = useState("Solar Installer");
  const [city, setCity] = useState("Lahore");
  const [openingBal, setOpeningBal] = useState(0);
  const [creditLimit, setCreditLimit] = useState(500000);
  const [terms, setTerms] = useState("15 Days Credit");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await createCustomer.mutateAsync({
        name: name.trim(),
        phone: phone.trim(),
        category,
        city,
        openingBalance: openingBal,
        creditLimit,
        terms,
      });
      onNavigate("ledgers");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save customer");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">Add New Customer</h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Create a real customer ledger account in PostgreSQL.
          </p>
        </div>
        <button
          onClick={() => onNavigate("ledgers")}
          className="text-xs font-semibold text-[#16A36A] hover:underline"
        >
          ← Back to Ledgers
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="min-w-0 space-y-5 rounded-[10px] border border-[#E4E7EC] bg-white p-6 lg:col-span-2"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Customer / Business Name *">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Hamza Solar Engineering"
                className={inputCls}
              />
            </Field>
            <Field label="Phone / WhatsApp *">
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 300 0000000"
                className={inputCls}
              />
            </Field>
            <Field label="Customer Category">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
                <option>Solar Installer</option>
                <option>EPC Contractor</option>
                <option>Walk-in Retail</option>
                <option>Commercial / Industrial</option>
              </select>
            </Field>
            <Field label="City">
              <select value={city} onChange={(e) => setCity(e.target.value)} className={inputCls}>
                {["Lahore", "Karachi", "Islamabad", "Multan", "Faisalabad", "Rawalpindi", "Gujranwala"].map(
                  (c) => (
                    <option key={c}>{c}</option>
                  ),
                )}
              </select>
            </Field>
          </div>

          <div className="grid gap-3 border-t border-[#E4E7EC] pt-5 sm:grid-cols-3">
            <Field label="Opening Balance (PKR)">
              <input
                type="number"
                value={openingBal}
                onChange={(e) => setOpeningBal(Number(e.target.value) || 0)}
                className={`${inputCls} font-mono tabular`}
              />
            </Field>
            <Field label="Credit Limit (PKR)">
              <input
                type="number"
                value={creditLimit}
                onChange={(e) => setCreditLimit(Number(e.target.value) || 0)}
                className={`${inputCls} font-mono tabular`}
              />
            </Field>
            <Field label="Payment Terms">
              <select value={terms} onChange={(e) => setTerms(e.target.value)} className={inputCls}>
                <option>Cash on Delivery</option>
                <option>7 Days Credit</option>
                <option>15 Days Credit</option>
                <option>30 Days Credit</option>
              </select>
            </Field>
          </div>

          {error && (
            <p className="rounded-lg bg-[#FFDAD6] px-3 py-2 text-xs font-medium text-[#93000A]">
              {error}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-2 border-t border-[#E4E7EC] pt-4">
            <button
              type="button"
              onClick={() => onNavigate("ledgers")}
              className="rounded-full border border-[#E4E7EC] px-4 py-2 text-xs font-semibold hover:bg-[#EFF1F4]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createCustomer.isPending}
              className="rounded-full bg-[#16A36A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#128A59] disabled:opacity-60"
            >
              {createCustomer.isPending ? "Saving..." : "Save Customer"}
            </button>
          </div>
        </form>

        <aside className="space-y-4">
          <div className="rounded-[10px] border border-[#14243A] bg-[#14243A] p-5 text-white">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B7C7E4]">
              Account Preview
            </p>
            <p className="mt-3 text-lg font-bold">{name || "New Customer Account"}</p>
            <p className="text-xs text-[#B7C7E4]">
              {category} · {city}
            </p>
            <p className="mt-1 font-mono text-xs text-[#C0FFD7]">{phone || "+92 3XX XXXXXXX"}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-3 text-xs">
              <div>
                <p className="text-[#B7C7E4]">Opening Bal</p>
                <p className="font-mono font-bold tabular">{formatPKR(openingBal)}</p>
              </div>
              <div>
                <p className="text-[#B7C7E4]">Credit Limit</p>
                <p className="font-mono font-bold tabular">{formatPKR(creditLimit)}</p>
              </div>
            </div>
          </div>

          <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-4">
            <p className="mb-3 text-xs font-semibold text-[#14243A]">Recent Customers</p>
            <div className="space-y-2">
              {customers.slice(0, 5).map((c) => (
                <div key={c.id} className="flex justify-between text-xs">
                  <span className="truncate font-medium text-[#182230]">{c.name}</span>
                  <span className="font-mono text-[#5F687C]">{c.city}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm outline-none focus:border-[#16A36A] focus:bg-white";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs">
      <span className="mb-1 block font-semibold text-[#5F687C]">{label}</span>
      {children}
    </label>
  );
}
