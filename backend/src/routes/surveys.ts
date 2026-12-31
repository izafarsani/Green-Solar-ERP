import { Router, Request, Response, NextFunction } from "express";
import { SurveyStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { cacheDel } from "../config/redis";

const router = Router();

const STATS_CACHE_KEY = "dashboard:stats";
const LEADS_LIST_CACHE_KEY = "leads:all";

const createSurveySchema = z.object({
  leadId: z.string().min(1),
  scheduledAt: z.string().datetime({ offset: true }).or(z.string().min(8)),
  surveyorName: z.string().min(2).max(100),
  status: z.nativeEnum(SurveyStatus).optional(),
  roofType: z.string().max(80).optional(),
  roofAreaSqm: z.coerce.number().positive().optional(),
  shadingNotes: z.string().max(500).optional(),
  recommendedKw: z.coerce.number().positive().optional(),
  findings: z.string().max(1000).optional(),
});

const updateSurveySchema = createSurveySchema.partial().omit({ leadId: true });

router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const statusParam = typeof req.query.status === "string" ? req.query.status : undefined;
    const surveys = await prisma.siteSurvey.findMany({
      where: {
        ...(statusParam && statusParam in SurveyStatus
          ? { status: statusParam as SurveyStatus }
          : {}),
      },
      include: {
        lead: {
          select: {
            id: true,
            fullName: true,
            company: true,
            city: true,
            phone: true,
          },
        },
      },
      orderBy: { scheduledAt: "asc" },
    });

    res.json({ data: surveys });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createSurveySchema.parse(req.body);
    const survey = await prisma.siteSurvey.create({
      data: {
        ...parsed,
        scheduledAt: new Date(parsed.scheduledAt),
      },
      include: {
        lead: {
          select: { id: true, fullName: true, company: true, city: true, phone: true },
        },
      },
    });

    await cacheDel(STATS_CACHE_KEY, LEADS_LIST_CACHE_KEY);
    res.status(201).json({ data: survey });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = updateSurveySchema.parse(req.body);
    const survey = await prisma.siteSurvey.update({
      where: { id: req.params.id },
      data: {
        ...parsed,
        ...(parsed.scheduledAt ? { scheduledAt: new Date(parsed.scheduledAt) } : {}),
      },
      include: {
        lead: {
          select: { id: true, fullName: true, company: true, city: true, phone: true },
        },
      },
    });

    await cacheDel(STATS_CACHE_KEY, LEADS_LIST_CACHE_KEY);
    res.json({ data: survey });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.siteSurvey.delete({
      where: { id: req.params.id },
    });

    await cacheDel(STATS_CACHE_KEY, LEADS_LIST_CACHE_KEY);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
