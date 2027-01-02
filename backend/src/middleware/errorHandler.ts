import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    error: "Not Found",
    message: `Route ${req.method} ${req.originalUrl} does not exist`,
  });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Validation Error",
      details: err.flatten().fieldErrors,
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2025") {
      res.status(404).json({ error: "Not Found", message: "Record not found" });
      return;
    }
    if (err.code === "P2002") {
      res.status(409).json({ error: "Conflict", message: "A record with this value already exists" });
      return;
    }
  }

  const statusCode =
    err instanceof Error && "statusCode" in err && typeof (err as { statusCode?: unknown }).statusCode === "number"
      ? (err as { statusCode: number }).statusCode
      : 500;

  console.error("[error]", err);
  res.status(statusCode).json({
    error: statusCode === 400 ? "Bad Request" : "Internal Server Error",
    message: err instanceof Error ? err.message : "Something went wrong",
  });
}
