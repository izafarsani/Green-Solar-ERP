import { Router } from "express";
import { prisma } from "../config/prisma";
import { isRedisConfigured, redis } from "../config/redis";

const router = Router();

router.get("/", async (_req, res) => {
  let database: "connected" | "disconnected" = "disconnected";
  let redisStatus: "connected" | "not_configured" | "error" = isRedisConfigured
    ? "error"
    : "not_configured";

  try {
    await prisma.$queryRaw`SELECT 1`;
    database = "connected";
  } catch {
    database = "disconnected";
  }

  if (redis) {
    try {
      await redis.ping();
      redisStatus = "connected";
    } catch {
      redisStatus = "error";
    }
  }

  const healthy = database === "connected";
  res.status(healthy ? 200 : 503).json({
    status: healthy ? "ok" : "degraded",
    service: "green-solar-erp-api",
    timestamp: new Date().toISOString(),
    database,
    redis: redisStatus,
  });
});

export default router;
