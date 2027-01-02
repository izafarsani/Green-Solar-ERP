import { useState, type FormEvent } from "react";
import { Database, Printer, ShieldCheck, UserPlus } from "lucide-react";
import {
  useInviteStaff,
  useSettings,
  useStaff,
  useUpdateSettings,
} from "../api/erpQueries";
import Modal from "../components/Modal";

export default function SettingsPage() {
  const [tab, setTab] = useState<"users" | "print" | "backup">("users");
  const [saved, setSaved] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const staff = useStaff().data ?? [];
  const setting = useSettings().data;
  const updateSettings = useUpdateSettings();
  const inviteStaff = useInviteStaff();

  const handleSaveSettings = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaved(false);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      await updateSettings.mutateAsync({
        shopName: String(fd.get("shopName") || ""),
        invoicePrefix: String(fd.get("invoicePrefix") || ""),
        phone: String(fd.get("phone") || ""),
        receiptFooter: String(fd.get("receiptFooter") || ""),
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings");
    }
  };

  const handleInvite = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      await inviteStaff.mutateAsync({
        name: String(fd.get("name") || ""),
        email: String(fd.get("email") || ""),
        password: String(fd.get("password") || ""),
        role: (String(fd.get("role")) as "ADMIN" | "MANAGER" | "CASHIER" | "INVENTORY") || "CASHIER",
      });
      setShowInvite(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add staff user");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
          Administration, Printing &amp; Backups
        </h1>
        <p className="mt-1 text-sm text-[#5F687C]">
          Manage RBAC users, shop settings, and print headers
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

      {error && (
        <p className="rounded-lg bg-[#FFDAD6] px-4 py-2 text-xs font-medium text-[#93000A]">
          {error}
        </p>
      )}

      {tab === "users" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="min-w-0 overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white lg:col-span-2">
            <div className="flex items-center justify-between border-b border-[#E4E7EC] px-5 py-4">
              <h2 className="text-base font-semibold text-[#14243A]">Shop Staff &amp; Roles</h2>
              <button
                onClick={() => {
                  setError(null);
                  setShowInvite(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#16A36A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#128A59]"
              >
                <UserPlus className="h-3.5 w-3.5" /> Add Staff User
              </button>
            </div>
            <table className="w-full min-w-[420px] text-left text-sm">
              <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase text-[#5F687C]">
                <tr>
                  <th className="px-5 py-3">Staff Name</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E7EC]">
                {staff.map((member) => (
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

          <form
            onSubmit={handleSaveSettings}
            key={setting?.updatedAt ?? "settings"}
            className="space-y-3 rounded-[10px] border border-[#E4E7EC] bg-white p-5"
          >
            <h2 className="text-base font-semibold text-[#14243A]">Shop Configuration</h2>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Shop Name</span>
              <input
                name="shopName"
                defaultValue={setting?.shopName ?? ""}
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Phone</span>
              <input
                name="phone"
                defaultValue={setting?.phone ?? ""}
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Invoice Prefix</span>
              <input
                name="invoicePrefix"
                defaultValue={setting?.invoicePrefix ?? ""}
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 font-mono text-sm"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Receipt Footer</span>
              <input
                name="receiptFooter"
                defaultValue={setting?.receiptFooter ?? ""}
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              />
            </label>
            <button
              type="submit"
              disabled={updateSettings.isPending}
              className="w-full rounded-full bg-[#16A36A] py-2 text-sm font-semibold text-white hover:bg-[#128A59]"
            >
              {updateSettings.isPending
                ? "Saving..."
                : saved
                  ? "Settings Saved"
                  : "Save Shop Settings"}
            </button>
          </form>
        </div>
      )}

      {tab === "print" && (
        <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-6">
          <h2 className="text-base font-semibold text-[#14243A]">A4 &amp; 80mm Print Header Preview</h2>
          <div className="mt-4 max-w-md rounded-lg border border-dashed border-[#8E9194] bg-[#F5F7FA] p-5 text-center font-mono text-xs">
            <p className="text-sm font-bold text-[#14243A]">{setting?.shopName ?? "GREEN SOLAR MALL"}</p>
            <p className="mt-1 text-[#5F687C]">{setting?.phone ?? ""}</p>
            <p className="mt-2 border-t border-dashed border-[#8E9194] pt-2 text-[#5F687C]">
              {setting?.receiptFooter ?? ""}
            </p>
          </div>
        </div>
      )}

      {tab === "backup" && (
        <div className="rounded-[10px] border border-[#E4E7EC] bg-white p-6">
          <h2 className="text-base font-semibold text-[#14243A]">Database Backups</h2>
          <p className="mt-1 text-sm text-[#5F687C]">
            Use pgAdmin 4 Backup locally, or Railway automated PostgreSQL backups in production.
          </p>
        </div>
      )}

      {showInvite && (
        <Modal title="Add Staff User" onClose={() => setShowInvite(false)}>
          <form onSubmit={handleInvite} className="space-y-3">
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Full Name *</span>
              <input
                name="name"
                required
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Email *</span>
              <input
                name="email"
                type="email"
                required
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs">
                <span className="mb-1 block font-semibold text-[#5F687C]">Password *</span>
                <input
                  name="password"
                  type="password"
                  minLength={6}
                  required
                  className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs">
                <span className="mb-1 block font-semibold text-[#5F687C]">Role *</span>
                <select
                  name="role"
                  className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
                >
                  <option value="CASHIER">Cashier</option>
                  <option value="MANAGER">Manager</option>
                  <option value="INVENTORY">Inventory Manager</option>
                  <option value="ADMIN">Admin / Owner</option>
                </select>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowInvite(false)}
                className="rounded-full border border-[#E4E7EC] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={inviteStaff.isPending}
                className="rounded-full bg-[#16A36A] px-5 py-2 text-xs font-semibold text-white"
              >
                Create User
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
