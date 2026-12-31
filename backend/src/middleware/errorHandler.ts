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

  console.error("[error]", err);
  res.status(500).json({
    error: "Internal Server Error",
    message: err instanceof Error ? err.message : "Something went wrong",
  });
}
