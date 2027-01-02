import { Router, Request, Response, NextFunction } from "express";
import { QuotationStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { formatDocNumber } from "../utils/docNumbers";

const router = Router();

const createQuotationSchema = z.object({
  customerId: z.string().optional().nullable(),
  customerName: z.string().min(1).max(120).optional(),
  validUntil: z.string().optional(),
  discount: z.coerce.number().int().min(0).default(0),
  notes: z.string().max(1000).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.coerce.number().int().min(1),
      }),
    )
    .min(1),
});

const statusSchema = z.object({
  status: z.nativeEnum(QuotationStatus),
});

router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const quotations = await prisma.quotation.findMany({
      include: { items: true },
      orderBy: { createdAt: "desc" },
    });
    res.json({ data: quotations });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createQuotationSchema.parse(req.body);
    const count = await prisma.quotation.count();
    const quoteNo = formatDocNumber("QT-2026-", count + 90);

    const products = await prisma.product.findMany({
      where: { id: { in: parsed.items.map((i) => i.productId) } },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    let subtotal = 0;
    const itemData = parsed.items.map((item) => {
      const p = productMap.get(item.productId);
      if (!p) throw new Error(`Product ${item.productId} not found`);
      const lineTotal = p.salePrice * item.qty;
      subtotal += lineTotal;
      return {
        productId: p.id,
        productName: p.name,
        qty: item.qty,
        unitPrice: p.salePrice,
        lineTotal,
      };
    });

    let customerName = parsed.customerName || "Walk-in Customer";
    if (parsed.customerId) {
      const c = await prisma.customer.findUnique({ where: { id: parsed.customerId } });
      if (c) customerName = c.name;
    }

    const validUntil = parsed.validUntil
      ? new Date(parsed.validUntil)
      : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const quotation = await prisma.quotation.create({
      data: {
        quoteNo,
        customerId: parsed.customerId ?? null,
        customerName,
        validUntil,
        subtotal,
        discount: parsed.discount,
        total: Math.max(0, subtotal - parsed.discount),
        notes: parsed.notes,
        items: { create: itemData },
      },
      include: { items: true },
    });

    res.status(201).json({ data: quotation });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/status", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status } = statusSchema.parse(req.body);
    const updated = await prisma.quotation.update({
      where: { id: req.params.id },
      data: { status },
      include: { items: true },
    });
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
