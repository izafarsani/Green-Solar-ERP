import type { PrismaClient } from "@prisma/client";

export type ChannelKey = "CASH" | "BANK_RAAST";

export interface ChannelBalances {
  cash: number;
  bankRaast: number;
  totalAvailable: number;
}

export function normalizeChannel(method?: string): ChannelKey {
  const m = (method || "").toUpperCase();
  if (m.includes("CASH")) return "CASH";
  return "BANK_RAAST";
}

export function formatChannelLabel(channel: ChannelKey): string {
  return channel === "CASH" ? "Cash" : "Bank / Raast";
}

export async function getChannelBalances(db: PrismaClient): Promise<ChannelBalances> {
  const [invoices, expenses, customerReceipts, supplierPayments, fundTxs] = await Promise.all([
    db.invoice.findMany({ select: { method: true, paid: true } }),
    db.expense.findMany({ select: { method: true, amount: true } }),
    db.ledgerEntry.findMany({
      where: {
        customerId: { not: null },
        credit: { gt: 0 },
        document: { startsWith: "RCPT (" },
      },
      select: { document: true, credit: true },
    }),
    db.ledgerEntry.findMany({
      where: {
        supplierId: { not: null },
        debit: { gt: 0 },
      },
      select: { document: true, debit: true },
    }),
    db.fundTransaction.findMany(),
  ]);

  let cashIn = 0;
  let bankIn = 0;

  for (const inv of invoices) {
    if (inv.paid <= 0) continue;
    if (inv.method === "CASH") cashIn += inv.paid;
    else bankIn += inv.paid;
  }

  for (const r of customerReceipts) {
    if (normalizeChannel(r.document) === "CASH") cashIn += r.credit;
    else bankIn += r.credit;
  }

  let cashOut = 0;
  let bankOut = 0;

  for (const e of expenses) {
    if (e.method === "CASH") cashOut += e.amount;
    else bankOut += e.amount;
  }

  for (const p of supplierPayments) {
    if (normalizeChannel(p.document) === "CASH") cashOut += p.debit;
    else bankOut += p.debit;
  }

  for (const tx of fundTxs) {
    if (tx.type === "OPENING_BALANCE") {
      if (tx.toChannel === "CASH") cashIn += tx.amount;
      else bankIn += tx.amount;
    } else if (tx.type === "TRANSFER") {
      if (tx.fromChannel === "CASH") cashOut += tx.amount;
      else if (tx.fromChannel === "BANK_RAAST") bankOut += tx.amount;

      if (tx.toChannel === "CASH") cashIn += tx.amount;
      else if (tx.toChannel === "BANK_RAAST") bankIn += tx.amount;
    }
  }

  const cash = cashIn - cashOut;
  const bankRaast = bankIn - bankOut;

  return {
    cash,
    bankRaast,
    totalAvailable: cash + bankRaast,
  };
}

export function insufficientFundsError(
  channelLabel: string,
  available: number,
  requested: number,
): Error & { statusCode: number } {
  const err = new Error(
    `Insufficient funds in ${channelLabel}. Available: PKR ${Math.max(0, available).toLocaleString("en-US")}, requested: PKR ${requested.toLocaleString("en-US")}.`,
  ) as Error & { statusCode: number };
  err.statusCode = 400;
  return err;
}
