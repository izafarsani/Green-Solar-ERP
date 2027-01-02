import { Router, Request, Response, NextFunction } from "express";
import { FundTxType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { cacheDel } from "../config/redis";
import {
  formatChannelLabel,
  getChannelBalances,
  insufficientFundsError,
} from "../utils/balances";
import { DASHBOARD_CACHE_KEY } from "./dashboard";

const router = Router();

const channelEnum = z.enum(["CASH", "BANK_RAAST"]);

const openingBalanceSchema = z.object({
  channel: channelEnum,
  amount: z.coerce.number().int().positive(),
  notes: z.string().max(250).optional(),
});

const transferSchema = z.object({
  fromChannel: channelEnum,
  toChannel: channelEnum,
  amount: z.coerce.number().int().positive(),
  notes: z.string().max(250).optional(),
});

router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [balances, transactions] = await Promise.all([
      getChannelBalances(prisma),
      prisma.fundTransaction.findMany({ orderBy: { createdAt: "desc" } }),
    ]);
    res.json({ data: { balances, transactions } });
  } catch (err) {
    next(err);
  }
});

router.post("/opening-balance", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = openingBalanceSchema.parse(req.body);
    const tx = await prisma.fundTransaction.create({
      data: {
        type: FundTxType.OPENING_BALANCE,
        fromChannel: null,
        toChannel: parsed.channel,
        amount: parsed.amount,
        notes: parsed.notes || `Opening balance added to ${formatChannelLabel(parsed.channel)}`,
      },
    });
    await cacheDel(DASHBOARD_CACHE_KEY);
    const balances = await getChannelBalances(prisma);
    res.status(201).json({ data: { transaction: tx, balances } });
  } catch (err) {
    next(err);
  }
});

router.post("/transfer", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = transferSchema.parse(req.body);

    if (parsed.fromChannel === parsed.toChannel) {
      const err = new Error("Source and destination channels must be different.") as Error & {
        statusCode?: number;
      };
      err.statusCode = 400;
      throw err;
    }

    const balances = await getChannelBalances(prisma);
    const available = parsed.fromChannel === "CASH" ? balances.cash : balances.bankRaast;

    if (available <= 0 || parsed.amount > available) {
      throw insufficientFundsError(formatChannelLabel(parsed.fromChannel), available, parsed.amount);
    }

    const tx = await prisma.fundTransaction.create({
      data: {
        type: FundTxType.TRANSFER,
        fromChannel: parsed.fromChannel,
        toChannel: parsed.toChannel,
        amount: parsed.amount,
        notes:
          parsed.notes ||
          `Transfer ${formatChannelLabel(parsed.fromChannel)} → ${formatChannelLabel(parsed.toChannel)}`,
      },
    });

    await cacheDel(DASHBOARD_CACHE_KEY);
    const updatedBalances = await getChannelBalances(prisma);
    res.status(201).json({ data: { transaction: tx, balances: updatedBalances } });
  } catch (err) {
    next(err);
  }
});

export default router;
