import { Router, Request, Response, NextFunction } from "express";
import { prisma } from "../config/prisma";
import { cacheGet, cacheSet } from "../config/redis";

const router = Router();
export const DASHBOARD_CACHE_KEY = "erp:dashboard:summary";

router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const cached = await cacheGet<Record<string, unknown>>(DASHBOARD_CACHE_KEY);
    if (cached) {
      res.json({ data: cached, cached: true });
      return;
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(startOfToday.getFullYear(), startOfToday.getMonth(), 1);

    const [
      todayInvoices,
      monthAgg,
      products,
      customerAgg,
      supplierAgg,
      expensesAgg,
      recentInvoices,
      openAccountsCount,
      supplierWithPayableCount,
    ] = await Promise.all([
      prisma.invoice.aggregate({
        where: { postedAt: { gte: startOfToday } },
        _sum: { total: true },
        _count: true,
      }),
      prisma.invoice.aggregate({
        where: { postedAt: { gte: startOfMonth } },
        _sum: { total: true, paid: true, profit: true },
        _count: true,
      }),
      prisma.product.findMany({
        where: { isActive: true },
        orderBy: { stock: "asc" },
      }),
      prisma.customer.aggregate({ _sum: { balance: true } }),
      prisma.supplier.aggregate({ _sum: { payable: true } }),
      prisma.expense.aggregate({
        where: { date: { gte: startOfMonth } },
        _sum: { amount: true },
      }),
      prisma.invoice.findMany({
        take: 6,
        orderBy: { postedAt: "desc" },
      }),
      prisma.customer.count({ where: { balance: { gt: 0 } } }),
      prisma.supplier.count({ where: { payable: { gt: 0 } } }),
    ]);

    const stockValue = products.reduce((sum, p) => sum + p.stock * p.purchasePrice, 0);
    const lowStockItems = products.filter((p) => p.stock <= p.minStock);

    const mtdSales = monthAgg._sum.total ?? 0;
    const mtdCollected = monthAgg._sum.paid ?? 0;
    const grossProfit = monthAgg._sum.profit ?? 0;
    const mtdExpenses = expensesAgg._sum.amount ?? 0;

    const payload = {
      todaySales: todayInvoices._sum.total ?? 0,
      todayInvoiceCount: todayInvoices._count,
      mtdSales,
      mtdInvoiceCount: monthAgg._count,
      mtdCollected,
      collectionRate: mtdSales > 0 ? Number(((mtdCollected / mtdSales) * 100).toFixed(1)) : 0,
      stockValue,
      totalSkus: products.length,
      receivables: customerAgg._sum.balance ?? 0,
      openAccountsCount,
      payables: supplierAgg._sum.payable ?? 0,
      supplierWithPayableCount,
      grossProfit,
      grossMargin: mtdSales > 0 ? Number(((grossProfit / mtdSales) * 100).toFixed(1)) : 0,
      mtdExpenses,
      netProfit: grossProfit - mtdExpenses,
      lowStockItems,
      recentInvoices,
    };

    await cacheSet(DASHBOARD_CACHE_KEY, payload, 60);
    res.json({ data: payload, cached: false });
  } catch (err) {
    next(err);
  }
});

export default router;
