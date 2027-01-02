import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { cacheDel } from "../config/redis";
import { DASHBOARD_CACHE_KEY } from "./dashboard";

const router = Router();

const createCustomerSchema = z.object({
  name: z.string().min(2).max(160),
  phone: z.string().min(5).max(30),
  category: z.string().max(80).default("Solar Installer"),
  city: z.string().max(80).default("Lahore"),
  cnicNtn: z.string().max(40).optional(),
  address: z.string().max(250).optional(),
  openingBalance: z.coerce.number().int().min(0).default(0),
  creditLimit: z.coerce.number().int().min(0).default(500000),
  terms: z.string().max(60).default("15 Days Credit"),
  notes: z.string().max(500).optional(),
});

const receiptSchema = z.object({
  amount: z.coerce.number().int().positive(),
  method: z.string().max(40).default("Bank / Raast"),
  notes: z.string().max(250).optional(),
});

router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const customers = await prisma.customer.findMany({
      include: {
        ledgerEntries: {
          orderBy: { date: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    res.json({ data: customers });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createCustomerSchema.parse(req.body);
    const customer = await prisma.customer.create({
      data: {
        ...parsed,
        balance: parsed.openingBalance,
        ...(parsed.openingBalance > 0
          ? {
              ledgerEntries: {
                create: {
                  document: "Opening Balance",
                  debit: parsed.openingBalance,
                  credit: 0,
                  runningBal: parsed.openingBalance,
                },
              },
            }
          : {}),
      },
      include: { ledgerEntries: true },
    });

    await cacheDel(DASHBOARD_CACHE_KEY);
    res.status(201).json({ data: customer });
  } catch (err) {
    next(err);
  }
});

router.get("/:id/ledger", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const entries = await prisma.ledgerEntry.findMany({
      where: { customerId: req.params.id },
      orderBy: { date: "asc" },
    });
    res.json({ data: entries });
  } catch (err) {
    next(err);
  }
});

router.post("/:id/receipt", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = receiptSchema.parse(req.body);
    const result = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findUnique({ where: { id: req.params.id } });
      if (!customer) throw new Error("Customer not found");
      const newBalance = customer.balance - parsed.amount;
      const entry = await tx.ledgerEntry.create({
        data: {
          customerId: customer.id,
          document: `RCPT (${parsed.method})`,
          debit: 0,
          credit: parsed.amount,
          runningBal: newBalance,
          notes: parsed.notes,
        },
      });
      await tx.customer.update({
        where: { id: customer.id },
        data: { balance: newBalance },
      });
      return { entry, balance: newBalance };
    });

    await cacheDel(DASHBOARD_CACHE_KEY);
    res.status(201).json({ data: result });
  } catch (err) {
    next(err);
  }
});

export default router;
