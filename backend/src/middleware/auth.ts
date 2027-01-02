import { Request, Response, NextFunction } from "express";
import { verifyToken, type TokenPayload } from "../utils/auth";

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : null;

  if (!token) {
    res.status(401).json({
      error: "Unauthorized",
      message: "Authentication required. Please sign in.",
    });
    return;
  }

  try {
    const payload = verifyToken(token);
    if (!payload) {
      res.status(401).json({
        error: "Unauthorized",
        message: "Invalid or expired session. Please sign in again.",
      });
      return;
    }
    req.user = payload;
    next();
  } catch {
    res.status(401).json({
      error: "Unauthorized",
      message: "Invalid authentication token.",
    });
  }
}

export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: "Unauthorized", message: "Authentication required." });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: "Forbidden",
        message: "You do not have permission to perform this action.",
      });
      return;
    }
    next();
  };
}
