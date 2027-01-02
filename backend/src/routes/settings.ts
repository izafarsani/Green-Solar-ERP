import { Router, Request, Response, NextFunction } from "express";
import { UserRole, UserStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { requireRole } from "../middleware/auth";
import { hashPassword } from "../utils/auth";

const router = Router();

const settingsSchema = z.object({
  shopName: z.string().min(2).max(160).optional(),
  branch: z.string().min(1).max(80).optional(),
  phone: z.string().min(5).max(30).optional(),
  invoicePrefix: z.string().min(2).max(20).optional(),
  receiptFooter: z.string().max(250).optional(),
});

const inviteStaffSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(6).default("demo12345"),
  role: z.nativeEnum(UserRole).default(UserRole.CASHIER),
});

router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const setting = await prisma.shopSetting.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    });
    res.json({ data: setting });
  } catch (err) {
    next(err);
  }
});

router.patch("/", requireRole("ADMIN", "MANAGER"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = settingsSchema.parse(req.body);
    const updated = await prisma.shopSetting.upsert({
      where: { id: "default" },
      update: parsed,
      create: { id: "default", ...parsed },
    });
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.get("/staff", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const staff = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });
    res.json({ data: staff });
  } catch (err) {
    next(err);
  }
});

router.post("/staff", requireRole("ADMIN"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = inviteStaffSchema.parse(req.body);
    const user = await prisma.user.create({
      data: {
        name: parsed.name,
        email: parsed.email.toLowerCase(),
        passwordHash: hashPassword(parsed.password),
        role: parsed.role,
        status: UserStatus.ACTIVE,
      },
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
    });
    res.status(201).json({ data: user });
  } catch (err) {
    next(err);
  }
});

export default router;
