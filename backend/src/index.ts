import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { isRedisConfigured } from "./config/redis";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import healthRouter from "./routes/health";
import leadsRouter from "./routes/leads";
import surveysRouter from "./routes/surveys";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.frontendUrl.split(",").map((origin) => origin.trim()),
    credentials: true,
  }),
);
app.use(express.json());
app.use(morgan(env.nodeEnv === "production" ? "combined" : "dev"));

app.get("/", (_req, res) => {
  res.json({
    name: "Green Solar ERP API",
    version: "1.0.0",
    health: "/api/health",
  });
});

app.use("/api/health", healthRouter);
app.use("/api/leads", leadsRouter);
app.use("/api/surveys", surveysRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`Green Solar ERP API running on http://localhost:${env.port}`);
  console.log(`Redis cache (Upstash): ${isRedisConfigured ? "enabled" : "disabled (no credentials)"}`);
});
