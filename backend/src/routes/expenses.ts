import { Router, Request, Response, NextFunction } from "express";
import { ExpenseMethod } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { cacheDel } from "../config/redis";
import { DASHBOARD_CACHE_KEY } from "./dashboard";

const router = Router();

const createExpenseSchema = z.object({
  date: z.string().optional(),
  category: z.string().min(2).max(80),
  description: z.string().min(2).max(250),
  method: z.nativeEnum(ExpenseMethod).default(ExpenseMethod.CASH),
  amount: z.coerce.number().int().positive(),
});

router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const expenses = await prisma.expense.findMany({ orderBy: { date: "desc" } });
    res.json({ data: expenses });
  } catch (err) {
    next(err);
  }
});

router.get("/report", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [invAgg, expAgg, byMethod] = await Promise.all([
      prisma.invoice.aggregate({
        _sum: { total: true, profit: true, paid: true },
      }),
      prisma.expense.aggregate({
        _sum: { amount: true },
      }),
      prisma.invoice.groupBy({
        by: ["method"],
        _sum: { paid: true },
      }),
    ]);

    const netSales = invAgg._sum.total ?? 0;
    const grossProfit = invAgg._sum.profit ?? 0;
    const cogs = netSales - grossProfit;
    const operatingExpenses = expAgg._sum.amount ?? 0;

    res.json({
      data: {
        netSales,
        cogs,
        grossProfit,
        grossMargin: netSales > 0 ? Number(((grossProfit / netSales) * 100).toFixed(1)) : 0,
        operatingExpenses,
        netProfit: grossProfit - operatingExpenses,
        collectionsByMethod: byMethod.map((row) => ({
          method: row.method,
          amount: row._sum.paid ?? 0,
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createExpenseSchema.parse(req.body);
    const expense = await prisma.expense.create({
      data: {
        category: parsed.category,
        description: parsed.description,
        method: parsed.method,
        amount: parsed.amount,
        date: parsed.date ? new Date(parsed.date) : new Date(),
      },
    });
    await cacheDel(DASHBOARD_CACHE_KEY);
    res.status(201).json({ data: expense });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.expense.delete({ where: { id: req.params.id } });
    await cacheDel(DASHBOARD_CACHE_KEY);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
