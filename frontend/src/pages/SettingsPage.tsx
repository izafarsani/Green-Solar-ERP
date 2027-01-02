import { useState } from "react";
import { Database, Printer, ShieldCheck, UserPlus } from "lucide-react";
import { useSettings, useStaff } from "../api/erpQueries";
import { STAFF } from "../data/mockData";

export default function SettingsPage() {
  const [tab, setTab] = useState<"users" | "print" | "backup">("users");
  const [saved, setSaved] = useState(false);
  const staffQuery = useStaff();
  const settingsQuery = useSettings();

  const staffList = staffQuery.data
    ? staffQuery.data.map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        role:
          m.role === "ADMIN"
            ? "Admin / Owner"
            : m.role === "INVENTORY"
              ? "Inventory Manager"
              : m.role === "MANAGER"
                ? "Manager"
                : "Cashier",
        status: m.status === "ACTIVE" ? "Active" : "Invited",
      }))
    : STAFF;

  const shopSetting = settingsQuery.data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
          Administration, Printing &amp; Backups
        </h1>
        <p className="mt-1 text-sm text-[#5F687C]">
          Manage users &amp; RBAC roles, A4 &amp; 80mm thermal print layouts, cloud backups, and audit logs
        </p>
      </div>

      <div className="inline-flex max-w-full overflow-x-auto rounded-lg border border-[#E4E7EC] bg-white p-1">
        {[
          { id: "users", label: "Users & Roles", icon: ShieldCheck },
          { id: "print", label: "A4 & 80mm Print", icon: Printer },
          { id: "backup", label: "Backup & Audit", icon: Database },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold ${
                tab === t.id ? "bg-[#14243A] text-white" : "text-[#5F687C]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "users" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="min-w-0 overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white lg:col-span-2">
            <div className="flex items-center justify-between border-b border-[#E4E7EC] px-5 py-4">
              <h2 className="text-base font-semibold text-[#14243A]">Shop Staff &amp; Roles</h2>
              <button className="inline-flex items-center gap-1.5 rounded-full bg-[#16A36A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#128A59]">
                <UserPlus className="h-3.5 w-3.5" /> Invite User
              </button>
            </div>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase text-[#5F687C]">
                <tr>
                  <th className="px-5 py-3">Staff Name</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {staffList.map((member) => (
                  <tr key={member.id}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#182230]">{member.name}</p>
                      <p className="text-xs text-[#5F687C]">{member.email}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <span className="inline-flex whitespace-nowrap rounded-full bg-[#14243A]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#14243A]">
                        {member.role}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <span className="inline-flex whitespace-nowrap rounded-full bg-[#C0FFD7] px-2.5 py-0.5 text-[11px] font-semibold text-[#003921]">
                        {member.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="space-y-3 rounded-[10px] border border-[#E4E7EC] bg-white p-5">
            <h2 className="text-base font-semibold text-[#14243A]">Shop Configuration</h2>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Shop Name</span>
              <input
                defaultValue={shopSetting?.shopName ?? "Green Solar Mall — Lahore"}
                key={shopSetting?.shopName ?? "default-shop"}
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Invoice Prefix</span>
              <input
                defaultValue={shopSetting?.invoicePrefix ?? "INV-2026-"}
                key={shopSetting?.invoicePrefix ?? "default-prefix"}
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 font-mono text-sm"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Tax Rule</span>
              <input
                readOnly
                value="Disabled (0%)"
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#EFF1F4] px-3 py-2 text-sm text-[#5F687C]"
              />
            </label>
            <button
              onClick={() => setSaved(true)}
              className="w-full rounded-full bg-[#16A36A] py-2 text-sm font-semibold text-white hover:bg-[#128A59]"
            >
              {saved ? "Settings Saved" : "Save Shop Settings"}
            </button>
          </section>
        </div>
      )}

      {tab === "print" && (
        <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-6">
          <h2 className="text-base font-semibold text-[#14243A]">A4 &amp; 80mm Print Header Preview</h2>
          <div className="mt-4 max-w-md rounded-lg border border-dashed border-[#8E9194] bg-[#F5F7FA] p-5 text-center font-mono text-xs">
            <p className="text-sm font-bold text-[#14243A]">GREEN SOLAR MALL</p>
            <p className="mt-1 text-[#5F687C]">Main Boulevard, Lahore · +92 300 0000000</p>
            <p className="mt-2 border-t border-dashed border-[#8E9194] pt-2 text-[#5F687C]">
              Thank you for choosing clean solar energy!
            </p>
          </div>
        </div>
      )}

      {tab === "backup" && (
        <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-6">
          <h2 className="text-base font-semibold text-[#14243A]">Cloud Backups &amp; Snapshots</h2>
          <p className="mt-1 text-sm text-[#5F687C]">
            PostgreSQL automated daily backups (local pgAdmin 4 in dev · Railway DB in production).
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="rounded-full bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#128A59]">
              Create Backup Now
            </button>
            <button className="rounded-full border border-[#E4E7EC] px-4 py-2 text-xs font-semibold hover:bg-[#EFF1F4]">
              Restore Snapshot
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
