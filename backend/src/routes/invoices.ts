import { Router, Request, Response, NextFunction } from "express";
import { InvoiceStatus, PaymentMethod } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { cacheDel } from "../config/redis";
import { formatDocNumber } from "../utils/docNumbers";
import { DASHBOARD_CACHE_KEY } from "./dashboard";

const router = Router();

const createInvoiceSchema = z.object({
  customerId: z.string().optional().nullable(),
  customerName: z.string().min(1).max(120).optional(),
  invoiceDiscount: z.coerce.number().int().min(0).default(0),
  amountReceived: z.coerce.number().int().min(0).default(0),
  method: z.nativeEnum(PaymentMethod).default(PaymentMethod.CASH),
  notes: z.string().max(500).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.coerce.number().int().min(1),
        lineDiscount: z.coerce.number().int().min(0).default(0),
      }),
    )
    .min(1),
});

router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const statusParam = typeof req.query.status === "string" ? req.query.status : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;

    const invoices = await prisma.invoice.findMany({
      where: {
        ...(statusParam && statusParam in InvoiceStatus
          ? { status: statusParam as InvoiceStatus }
          : {}),
        ...(search
          ? {
              OR: [
                { invoiceNo: { contains: search, mode: "insensitive" } },
                { customerName: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: { items: true },
      orderBy: { postedAt: "desc" },
    });

    res.json({ data: invoices });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createInvoiceSchema.parse(req.body);

    const created = await prisma.$transaction(async (tx) => {
      const settings = await tx.shopSetting.findUnique({ where: { id: "default" } });
      const prefix = settings?.invoicePrefix || "INV-2026-";
      const count = await tx.invoice.count();
      const invoiceNo = formatDocNumber(prefix, count + 141);

      const productIds = parsed.items.map((i) => i.productId);
      const products = await tx.product.findMany({ where: { id: { in: productIds } } });
      const productMap = new Map(products.map((p) => [p.id, p]));

      let subtotal = 0;
      let totalProfit = 0;
      const summaryParts: string[] = [];

      const lineData = parsed.items.map((item) => {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new Error(`Product ${item.productId} not found`);
        }
        const lineTotal = Math.max(0, product.salePrice * item.qty - item.lineDiscount);
        const lineProfit = lineTotal - product.purchasePrice * item.qty;
        subtotal += lineTotal;
        totalProfit += lineProfit;
        summaryParts.push(`${item.qty}× ${product.name.split(" ").slice(0, 2).join(" ")}`);

        return {
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          qty: item.qty,
          unitPrice: product.salePrice,
          unitCost: product.purchasePrice,
          lineDiscount: item.lineDiscount,
          lineTotal,
          lineProfit,
        };
      });

      const total = Math.max(0, subtotal - parsed.invoiceDiscount);
      const profit = totalProfit - parsed.invoiceDiscount;
      const paid = Math.min(total, parsed.amountReceived);
      const balance = Math.max(0, total - paid);

      // Walk-in customers must pay in full (partial/credit requires a customer account)
      if (!parsed.customerId && (balance > 0 || parsed.method === PaymentMethod.PARTIAL || parsed.method === PaymentMethod.CREDIT)) {
        const err = new Error(
          "Walk-in customers must pay the full amount. Please add the customer first for partial or credit payments.",
        ) as Error & { statusCode?: number };
        err.statusCode = 400;
        throw err;
      }

      const status: InvoiceStatus =
        balance === 0 ? InvoiceStatus.PAID : paid > 0 ? InvoiceStatus.PARTIAL : InvoiceStatus.CREDIT;

      let resolvedCustomerName = parsed.customerName || "Walk-in Retail";
      let customer = null;
      if (parsed.customerId) {
        customer = await tx.customer.findUnique({ where: { id: parsed.customerId } });
        if (customer) resolvedCustomerName = customer.name;
      }

      const invoice = await tx.invoice.create({
        data: {
          invoiceNo,
          customerId: customer?.id ?? null,
          customerName: resolvedCustomerName,
          itemsSummary: summaryParts.join(", "),
          subtotal,
          invoiceDiscount: parsed.invoiceDiscount,
          tax: 0,
          total,
          paid,
          balance,
          profit,
          method: parsed.method,
          status,
          notes: parsed.notes,
          items: { create: lineData },
        },
        include: { items: true },
      });

      // Deduct stock atomically
      for (const line of lineData) {
        await tx.product.update({
          where: { id: line.productId },
          data: { stock: { decrement: line.qty } },
        });
      }

      // Update customer balance & ledger entries if linked to a customer account
      if (customer) {
        const afterInvoice = customer.balance + total;
        await tx.ledgerEntry.create({
          data: {
            customerId: customer.id,
            document: invoiceNo,
            debit: total,
            credit: 0,
            runningBal: afterInvoice,
          },
        });

        let finalBal = afterInvoice;
        if (paid > 0) {
          finalBal = afterInvoice - paid;
          await tx.ledgerEntry.create({
            data: {
              customerId: customer.id,
              document: `RCPT-${invoiceNo.replace(/^INV-/, "")} (${parsed.method})`,
              debit: 0,
              credit: paid,
              runningBal: finalBal,
            },
          });
        }

        await tx.customer.update({
          where: { id: customer.id },
          data: { balance: finalBal },
        });
      }

      return invoice;
    });

    await cacheDel(DASHBOARD_CACHE_KEY);
    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
});

export default router;
