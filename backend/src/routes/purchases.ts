import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { cacheDel } from "../config/redis";
import {
  formatChannelLabel,
  getChannelBalances,
  insufficientFundsError,
  normalizeChannel,
} from "../utils/balances";
import { formatDocNumber } from "../utils/docNumbers";
import { DASHBOARD_CACHE_KEY } from "./dashboard";

const router = Router();

const createPurchaseSchema = z.object({
  supplierId: z.string().min(1),
  supplierInvoiceNo: z.string().max(80).optional(),
  tradeDiscount: z.coerce.number().int().min(0).default(0),
  paid: z.coerce.number().int().min(0).default(0),
  paymentMethod: z.string().max(40).default("Cash"),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.coerce.number().int().min(1),
        unitCost: z.coerce.number().int().min(0).optional(),
      }),
    )
    .min(1),
});

router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const purchases = await prisma.purchase.findMany({
      include: {
        supplier: { select: { id: true, name: true, city: true } },
        items: true,
      },
      orderBy: { receivedAt: "desc" },
    });
    res.json({ data: purchases });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createPurchaseSchema.parse(req.body);

    if (parsed.paid > 0) {
      const balances = await getChannelBalances(prisma);
      const channel = normalizeChannel(parsed.paymentMethod);
      const available = channel === "CASH" ? balances.cash : balances.bankRaast;
      if (available <= 0 || parsed.paid > available) {
        throw insufficientFundsError(formatChannelLabel(channel), available, parsed.paid);
      }
    }

    const purchase = await prisma.$transaction(async (tx) => {
      const supplier = await tx.supplier.findUnique({ where: { id: parsed.supplierId } });
      if (!supplier) throw new Error("Supplier not found");

      const count = await tx.purchase.count();
      const poNo = formatDocNumber("PO-2026-", count + 48);

      const products = await tx.product.findMany({
        where: { id: { in: parsed.items.map((i) => i.productId) } },
      });
      const productMap = new Map(products.map((p) => [p.id, p]));

      let subtotal = 0;
      const lineData = parsed.items.map((item) => {
        const p = productMap.get(item.productId);
        if (!p) throw new Error(`Product ${item.productId} not found`);
        const unitCost = item.unitCost ?? p.purchasePrice;
        const lineTotal = unitCost * item.qty;
        subtotal += lineTotal;
        return {
          productId: p.id,
          productName: p.name,
          qty: item.qty,
          unitCost,
          lineTotal,
        };
      });

      const total = Math.max(0, subtotal - parsed.tradeDiscount);
      const paid = Math.min(total, parsed.paid);
      const payable = Math.max(0, total - paid);

      const created = await tx.purchase.create({
        data: {
          poNo,
          supplierId: supplier.id,
          supplierInvoiceNo: parsed.supplierInvoiceNo,
          subtotal,
          tradeDiscount: parsed.tradeDiscount,
          total,
          paid,
          payable,
          items: { create: lineData },
        },
        include: { supplier: true, items: true },
      });

      // Increase stock & update weighted average purchase cost
      for (const line of lineData) {
        const existing = productMap.get(line.productId)!;
        const totalQty = existing.stock + line.qty;
        const weightedCost =
          totalQty > 0
            ? Math.round(
                (existing.stock * existing.purchasePrice + line.qty * line.unitCost) / totalQty,
              )
            : line.unitCost;

        await tx.product.update({
          where: { id: line.productId },
          data: {
            stock: totalQty,
            purchasePrice: weightedCost,
          },
        });
      }

      // Update supplier payable & ledger entries
      const afterPo = supplier.payable + total;
      await tx.ledgerEntry.create({
        data: {
          supplierId: supplier.id,
          document: poNo,
          debit: 0,
          credit: total,
          runningBal: afterPo,
        },
      });

      let finalPayable = afterPo;
      if (paid > 0) {
        finalPayable = afterPo - paid;
        await tx.ledgerEntry.create({
          data: {
            supplierId: supplier.id,
            document: `PAY-${poNo.replace(/^PO-/, "")} (${parsed.paymentMethod})`,
            debit: paid,
            credit: 0,
            runningBal: finalPayable,
          },
        });
      }

      await tx.supplier.update({
        where: { id: supplier.id },
        data: { payable: finalPayable },
      });

      return created;
    });

    await cacheDel(DASHBOARD_CACHE_KEY);
    res.status(201).json({ data: purchase });
  } catch (err) {
    next(err);
  }
});

export default router;
