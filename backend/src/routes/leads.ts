import { Router, Request, Response, NextFunction } from "express";
import { LeadStatus, PropertyType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { cacheDel, cacheGet, cacheSet } from "../config/redis";

const router = Router();

const LEADS_LIST_CACHE_KEY = "leads:all";
const STATS_CACHE_KEY = "dashboard:stats";

const createLeadSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().min(5).max(30),
  company: z.string().max(120).optional(),
  city: z.string().max(80).optional(),
  address: z.string().max(250).optional(),
  propertyType: z.nativeEnum(PropertyType).optional(),
  estimatedKw: z.coerce.number().positive().optional(),
  monthlyBillUsd: z.coerce.number().nonnegative().optional(),
  status: z.nativeEnum(LeadStatus).optional(),
  source: z.string().max(80).optional(),
  notes: z.string().max(1000).optional(),
});

const updateLeadSchema = createLeadSchema.partial();

router.get("/stats", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const cached = await cacheGet<Record<string, unknown>>(STATS_CACHE_KEY);
    if (cached) {
      res.json({ data: cached, cached: true });
      return;
    }

    const [totalLeads, wonLeads, totalSurveys, scheduledSurveys, pipelineAgg] = await Promise.all([
      prisma.lead.count(),
      prisma.lead.count({ where: { status: LeadStatus.WON } }),
      prisma.siteSurvey.count(),
      prisma.siteSurvey.count({ where: { status: "SCHEDULED" } }),
      prisma.lead.aggregate({
        _sum: { estimatedKw: true },
      }),
    ]);

    const stats = {
      totalLeads,
      wonLeads,
      totalSurveys,
      scheduledSurveys,
      pipelineKw: Number((pipelineAgg._sum.estimatedKw ?? 0).toFixed(1)),
    };

    await cacheSet(STATS_CACHE_KEY, stats, 60);
    res.json({ data: stats, cached: false });
  } catch (err) {
    next(err);
  }
});

router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const statusParam = typeof req.query.status === "string" ? req.query.status : undefined;
    const searchParam = typeof req.query.search === "string" ? req.query.search.trim() : undefined;

    if (!statusParam && !searchParam) {
      const cached = await cacheGet<unknown[]>(LEADS_LIST_CACHE_KEY);
      if (cached) {
        res.json({ data: cached, cached: true });
        return;
      }
    }

    const leads = await prisma.lead.findMany({
      where: {
        ...(statusParam && statusParam in LeadStatus
          ? { status: statusParam as LeadStatus }
          : {}),
        ...(searchParam
          ? {
              OR: [
                { fullName: { contains: searchParam, mode: "insensitive" } },
                { company: { contains: searchParam, mode: "insensitive" } },
                { city: { contains: searchParam, mode: "insensitive" } },
                { phone: { contains: searchParam, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        _count: {
          select: { siteSurveys: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!statusParam && !searchParam) {
      await cacheSet(LEADS_LIST_CACHE_KEY, leads, 60);
    }

    res.json({ data: leads, cached: false });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const lead = await prisma.lead.findUnique({
      where: { id: req.params.id },
      include: {
        siteSurveys: {
          orderBy: { scheduledAt: "desc" },
        },
      },
    });

    if (!lead) {
      res.status(404).json({ error: "Not Found", message: "Lead not found" });
      return;
    }

    res.json({ data: lead });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createLeadSchema.parse(req.body);
    const lead = await prisma.lead.create({
      data: {
        ...parsed,
        email: parsed.email || null,
      },
    });

    await cacheDel(LEADS_LIST_CACHE_KEY, STATS_CACHE_KEY);
    res.status(201).json({ data: lead });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = updateLeadSchema.parse(req.body);
    const lead = await prisma.lead.update({
      where: { id: req.params.id },
      data: {
        ...parsed,
        ...(parsed.email !== undefined ? { email: parsed.email || null } : {}),
      },
    });

    await cacheDel(LEADS_LIST_CACHE_KEY, STATS_CACHE_KEY);
    res.json({ data: lead });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.lead.delete({
      where: { id: req.params.id },
    });

    await cacheDel(LEADS_LIST_CACHE_KEY, STATS_CACHE_KEY);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
