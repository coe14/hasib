import type { RequestHandler } from "express";
import type { Role } from "@prisma/client";
import type { Db } from "../lib/prisma.js";
import { verifyAccessToken } from "../lib/auth.js";

declare global {
  namespace Express {
    interface Request { user?: { id: string; role: Role } }
  }
}

export function requireAuth(db: Db): RequestHandler {
  return async (req, res, next) => {
    const token = /^Bearer (\S+)$/i.exec(req.get("authorization") ?? "")?.[1];
    const id = token && verifyAccessToken(token);
    const user = id && await db.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!user) return res.status(401).json({ error: "Authentication required" });
    req.user = user;
    next();
  };
}

export function requireRole(role: Role): RequestHandler {
  return (req, res, next) => {
    if (req.user?.role !== role) return res.status(403).json({ error: "Forbidden" });
    next();
  };
}
