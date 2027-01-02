import { useState, type FormEvent } from "react";
import { ArrowLeftRight, ArrowUpRight, Download, Plus, Printer } from "lucide-react";
import {
  useAddOpeningBalance,
  useFunds,
  useReportSummary,
  useTransferFunds,
} from "../api/erpQueries";
import Modal from "../components/Modal";
import type { RouteId } from "../types/erp";
import { downloadCsv } from "../utils/exportCsv";
import { formatPKR } from "../utils/format";

function channelLabel(ch: string | null) {
  if (!ch) return "—";
  return ch === "CASH" ? "Cash" : "Bank / Raast";
}

export default function ReportsPage({ onNavigate }: { onNavigate: (r: RouteId) => void }) {
  const report = useReportSummary().data;
  const funds = useFunds().data;
  const addOpening = useAddOpeningBalance();
  const transferFunds = useTransferFunds();

  const balances = funds?.balances ?? report?.balances;
  const transactions = funds?.transactions ?? [];
  const totalCollected = (report?.collectionsByMethod ?? []).reduce((s, x) => s + x.amount, 0);

  const [showOpeningModal, setShowOpeningModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [fromCh, setFromCh] = useState<"CASH" | "BANK_RAAST">("CASH");
  const [toCh, setToCh] = useState<"CASH" | "BANK_RAAST">("BANK_RAAST");
  const [modalError, setModalError] = useState<string | null>(null);

  const handleOpeningSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setModalError(null);
    const fd = new FormData(e.currentTarget);
    try {
      await addOpening.mutateAsync({
        channel: (String(fd.get("channel")) as "CASH" | "BANK_RAAST") || "CASH",
        amount: Number(fd.get("amount") || 0),
        notes: String(fd.get("notes") || "").trim() || undefined,
      });
      setShowOpeningModal(false);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Failed to add opening balance");
    }
  };

  const handleTransferSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setModalError(null);
    const fd = new FormData(e.currentTarget);
    try {
      await transferFunds.mutateAsync({
        fromChannel: fromCh,
        toChannel: toCh,
        amount: Number(fd.get("amount") || 0),
        notes: String(fd.get("notes") || "").trim() || undefined,
      });
      setShowTransferModal(false);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Transfer failed");
    }
  };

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
          <h1 className="text-2xl font-bold tracking-tight text-[#14243A]">
            Financial Reports &amp; Funds
          </h1>
          <p className="mt-1 text-sm text-[#5F687C]">
            Live Profit &amp; Loss, channel opening balances, and internal fund transfers
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setModalError(null);
              setShowOpeningModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#14243A] bg-white px-4 py-2 text-xs font-semibold text-[#14243A] hover:bg-[#14243A] hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Opening Balance
          </button>
          <button
            onClick={() => {
              setModalError(null);
              setShowTransferModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#16A36A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#128A59]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" /> Transfer Funds
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E7EC] bg-white px-4 py-2 text-xs font-semibold hover:bg-[#EFF1F4]"
          >
            <Printer className="h-3.5 w-3.5" /> Print
          </button>
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E7EC] bg-white px-4 py-2 text-xs font-semibold hover:bg-[#EFF1F4]"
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

      {/* Fund Movements History */}
      <section className="overflow-x-auto rounded-[10px] border border-[#E4E7EC] bg-white">
        <div className="border-b border-[#E4E7EC] px-5 py-4">
          <h2 className="text-base font-semibold text-[#14243A]">
            Fund Movements (Opening Balances &amp; Transfers)
          </h2>
        </div>
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-[#E4E7EC] bg-[#F5F7FA] text-[11px] font-semibold uppercase text-[#5F687C]">
            <tr>
              <th className="whitespace-nowrap px-5 py-3">Date</th>
              <th className="whitespace-nowrap px-5 py-3">Type</th>
              <th className="whitespace-nowrap px-5 py-3">From → To</th>
              <th className="whitespace-nowrap px-5 py-3">Notes</th>
              <th className="whitespace-nowrap px-5 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E7EC]">
            {transactions.map((tx) => (
              <tr key={tx.id} className="hover:bg-[#F5F7FA]/70">
                <td className="whitespace-nowrap px-5 py-3 text-xs text-[#5F687C]">
                  {new Date(tx.createdAt).toLocaleString()}
                </td>
                <td className="whitespace-nowrap px-5 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      tx.type === "OPENING_BALANCE"
                        ? "bg-[#C0FFD7] text-[#003921]"
                        : "bg-[#D4E3FF] text-[#0B1C32]"
                    }`}
                  >
                    {tx.type === "OPENING_BALANCE" ? "Opening Balance" : "Transfer"}
                  </span>
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-xs font-semibold text-[#14243A]">
                  {tx.type === "OPENING_BALANCE"
                    ? channelLabel(tx.toChannel)
                    : `${channelLabel(tx.fromChannel)} → ${channelLabel(tx.toChannel)}`}
                </td>
                <td className="px-5 py-3 text-xs text-[#5F687C]">{tx.notes || "—"}</td>
                <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-xs font-bold text-[#16A36A] tabular">
                  {formatPKR(tx.amount)}
                </td>
              </tr>
            ))}
            {transactions.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-sm text-[#5F687C]">
                  No opening balances or transfers recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      {/* Opening Balance Modal */}
      {showOpeningModal && (
        <Modal title="Add Channel Opening Balance" onClose={() => setShowOpeningModal(false)}>
          <form onSubmit={handleOpeningSubmit} className="space-y-3">
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Payment Channel *</span>
              <select
                name="channel"
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              >
                <option value="CASH">Cash</option>
                <option value="BANK_RAAST">Bank / Raast</option>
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
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Notes</span>
              <input
                name="notes"
                placeholder="e.g. Initial cash drawer float"
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              />
            </label>
            {modalError && (
              <p className="rounded-lg bg-[#FFDAD6] px-3 py-2 text-xs font-medium text-[#93000A]">
                {modalError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowOpeningModal(false)}
                className="rounded-full border border-[#E4E7EC] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addOpening.isPending}
                className="rounded-full bg-[#16A36A] px-5 py-2 text-xs font-semibold text-white"
              >
                {addOpening.isPending ? "Saving..." : "Add Balance"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Transfer Funds Modal */}
      {showTransferModal && (
        <Modal title="Transfer Funds Between Channels" onClose={() => setShowTransferModal(false)}>
          <form onSubmit={handleTransferSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs">
                <span className="mb-1 block font-semibold text-[#5F687C]">From Channel</span>
                <select
                  value={fromCh}
                  onChange={(e) => {
                    const next = e.target.value as "CASH" | "BANK_RAAST";
                    setFromCh(next);
                    setToCh(next === "CASH" ? "BANK_RAAST" : "CASH");
                  }}
                  className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
                >
                  <option value="CASH">Cash</option>
                  <option value="BANK_RAAST">Bank / Raast</option>
                </select>
              </label>
              <label className="block text-xs">
                <span className="mb-1 block font-semibold text-[#5F687C]">To Channel</span>
                <select
                  value={toCh}
                  onChange={(e) => setToCh(e.target.value as "CASH" | "BANK_RAAST")}
                  className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
                >
                  <option value="CASH">Cash</option>
                  <option value="BANK_RAAST">Bank / Raast</option>
                </select>
              </label>
            </div>
            <div className="rounded-lg bg-[#F5F7FA] p-2.5 text-xs">
              Available in <strong>{channelLabel(fromCh)}</strong>:{" "}
              <span className="font-mono font-bold text-[#16A36A] tabular">
                {formatPKR(
                  Math.max(0, fromCh === "CASH" ? balances?.cash ?? 0 : balances?.bankRaast ?? 0),
                )}
              </span>
            </div>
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
            <label className="block text-xs">
              <span className="mb-1 block font-semibold text-[#5F687C]">Notes</span>
              <input
                name="notes"
                placeholder="e.g. Deposited cash into Meezan Bank"
                className="w-full rounded-lg border border-[#E4E7EC] bg-[#F5F7FA] px-3 py-2 text-sm"
              />
            </label>
            {modalError && (
              <p className="rounded-lg bg-[#FFDAD6] px-3 py-2 text-xs font-medium text-[#93000A]">
                {modalError}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowTransferModal(false)}
                className="rounded-full border border-[#E4E7EC] px-4 py-2 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={transferFunds.isPending}
                className="rounded-full bg-[#16A36A] px-5 py-2 text-xs font-semibold text-white"
              >
                {transferFunds.isPending ? "Transferring..." : "Transfer Now"}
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
