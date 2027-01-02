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
import { DASHBOARD_CACHE_KEY } from "./dashboard";

const router = Router();

const createSupplierSchema = z.object({
  name: z.string().min(2).max(160),
  phone: z.string().min(5).max(30),
  city: z.string().max(80).default("Lahore"),
  address: z.string().max(250).optional(),
  payable: z.coerce.number().int().min(0).default(0),
});

const paymentSchema = z.object({
  amount: z.coerce.number().int().positive(),
  method: z.string().max(40).default("Bank Transfer"),
  notes: z.string().max(250).optional(),
});

router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const suppliers = await prisma.supplier.findMany({
      include: {
        ledgerEntries: {
          orderBy: { date: "asc" },
        },
      },
      orderBy: { name: "asc" },
    });
    res.json({ data: suppliers });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createSupplierSchema.parse(req.body);
    const supplier = await prisma.supplier.create({
      data: {
        ...parsed,
        ...(parsed.payable > 0
          ? {
              ledgerEntries: {
                create: {
                  document: "Opening Payable",
                  debit: 0,
                  credit: parsed.payable,
                  runningBal: parsed.payable,
                },
              },
            }
          : {}),
      },
      include: { ledgerEntries: true },
    });
    await cacheDel(DASHBOARD_CACHE_KEY);
    res.status(201).json({ data: supplier });
  } catch (err) {
    next(err);
  }
});

router.post("/:id/payment", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = paymentSchema.parse(req.body);

    const balances = await getChannelBalances(prisma);
    const channel = normalizeChannel(parsed.method);
    const available = channel === "CASH" ? balances.cash : balances.bankRaast;

    if (available <= 0 || parsed.amount > available) {
      throw insufficientFundsError(formatChannelLabel(channel), available, parsed.amount);
    }

    const result = await prisma.$transaction(async (tx) => {
      const supplier = await tx.supplier.findUnique({ where: { id: req.params.id } });
      if (!supplier) throw new Error("Supplier not found");
      const newPayable = supplier.payable - parsed.amount;
      const entry = await tx.ledgerEntry.create({
        data: {
          supplierId: supplier.id,
          document: `PAY (${parsed.method})`,
          debit: parsed.amount,
          credit: 0,
          runningBal: newPayable,
          notes: parsed.notes,
        },
      });
      await tx.supplier.update({
        where: { id: supplier.id },
        data: { payable: newPayable },
      });
      return { entry, payable: newPayable };
    });

    await cacheDel(DASHBOARD_CACHE_KEY);
    res.status(201).json({ data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
