import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { isRedisConfigured } from "./config/redis";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import authRouter from "./routes/auth";
import customersRouter from "./routes/customers";
import dashboardRouter from "./routes/dashboard";
import expensesRouter from "./routes/expenses";
import healthRouter from "./routes/health";
import invoicesRouter from "./routes/invoices";
import leadsRouter from "./routes/leads";
import productsRouter from "./routes/products";
import purchasesRouter from "./routes/purchases";
import quotationsRouter from "./routes/quotations";
import settingsRouter from "./routes/settings";
import suppliersRouter from "./routes/suppliers";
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
    name: "Green Solar Mall ERP API",
    version: "1.0.0",
    health: "/api/health",
    modules: [
      "/api/auth",
      "/api/dashboard",
      "/api/products",
      "/api/customers",
      "/api/suppliers",
      "/api/invoices",
      "/api/quotations",
      "/api/purchases",
      "/api/expenses",
      "/api/settings",
    ],
  });
});

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/products", productsRouter);
app.use("/api/customers", customersRouter);
app.use("/api/suppliers", suppliersRouter);
app.use("/api/invoices", invoicesRouter);
app.use("/api/quotations", quotationsRouter);
app.use("/api/purchases", purchasesRouter);
app.use("/api/expenses", expensesRouter);
app.use("/api/settings", settingsRouter);

// Legacy starter CRM routes (kept intact)
app.use("/api/leads", leadsRouter);
app.use("/api/surveys", surveysRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`Green Solar Mall ERP API running on http://localhost:${env.port}`);
  console.log(`Redis cache (Upstash): ${isRedisConfigured ? "enabled" : "disabled (no credentials)"}`);
});
