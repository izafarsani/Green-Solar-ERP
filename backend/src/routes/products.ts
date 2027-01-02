import { Router, Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { cacheDel } from "../config/redis";
import { DASHBOARD_CACHE_KEY } from "./dashboard";

const router = Router();

const productSchema = z.object({
  sku: z.string().min(2).max(40),
  name: z.string().min(2).max(160),
  subtitle: z.string().max(160).optional(),
  category: z.string().min(2).max(80),
  brand: z.string().min(1).max(80),
  unit: z.string().min(1).max(24).default("pcs"),
  conversionNote: z.string().max(80).optional(),
  stock: z.coerce.number().int().min(0).default(0),
  minStock: z.coerce.number().int().min(0).default(5),
  purchasePrice: z.coerce.number().int().min(0),
  salePrice: z.coerce.number().int().min(0),
});

const adjustSchema = z.object({
  delta: z.coerce.number().int(),
});

router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const category = typeof req.query.category === "string" ? req.query.category : undefined;
    const brand = typeof req.query.brand === "string" ? req.query.brand : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined;
    const lowStock = req.query.lowStock === "true";

    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        ...(category && category !== "All" ? { category } : {}),
        ...(brand && brand !== "All" ? { brand } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { sku: { contains: search, mode: "insensitive" } },
                { brand: { contains: search, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      orderBy: { name: "asc" },
    });

    const data = lowStock ? products.filter((p) => p.stock <= p.minStock) : products;
    res.json({ data });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = productSchema.parse(req.body);
    const product = await prisma.product.create({ data: parsed });
    await cacheDel(DASHBOARD_CACHE_KEY);
    res.status(201).json({ data: product });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = productSchema.partial().parse(req.body);
    const product = await prisma.product.update({
      where: { id: req.params.id },
      data: parsed,
    });
    await cacheDel(DASHBOARD_CACHE_KEY);
    res.json({ data: product });
  } catch (err) {
    next(err);
  }
});

router.post("/:id/adjust", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { delta } = adjustSchema.parse(req.body);
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      res.status(404).json({ error: "Not Found", message: "Product not found" });
      return;
    }
    const nextStock = Math.max(0, existing.stock + delta);
    const updated = await prisma.product.update({
      where: { id: req.params.id },
      data: { stock: nextStock },
    });
    await cacheDel(DASHBOARD_CACHE_KEY);
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.product.update({
      where: { id: req.params.id },
      data: { isActive: false },
    });
    await cacheDel(DASHBOARD_CACHE_KEY);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
