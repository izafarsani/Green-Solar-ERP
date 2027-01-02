import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { isRedisConfigured } from "./config/redis";
import { requireAuth } from "./middleware/auth";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import authRouter from "./routes/auth";
import customersRouter from "./routes/customers";
import dashboardRouter from "./routes/dashboard";
import expensesRouter from "./routes/expenses";
import fundsRouter from "./routes/funds";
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

// Public routes
app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);

// Protected ERP routes (require valid bearer token)
app.use("/api/dashboard", requireAuth, dashboardRouter);
app.use("/api/products", requireAuth, productsRouter);
app.use("/api/customers", requireAuth, customersRouter);
app.use("/api/suppliers", requireAuth, suppliersRouter);
app.use("/api/invoices", requireAuth, invoicesRouter);
app.use("/api/quotations", requireAuth, quotationsRouter);
app.use("/api/purchases", requireAuth, purchasesRouter);
app.use("/api/expenses", requireAuth, expensesRouter);
app.use("/api/funds", requireAuth, fundsRouter);
app.use("/api/settings", requireAuth, settingsRouter);

// Legacy starter CRM routes (protected)
app.use("/api/leads", requireAuth, leadsRouter);
app.use("/api/surveys", requireAuth, surveysRouter);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`Green Solar Mall ERP API running on http://localhost:${env.port}`);
  console.log(`Redis cache (Upstash): ${isRedisConfigured ? "enabled" : "disabled (no credentials)"}`);
});
