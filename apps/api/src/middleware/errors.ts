import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";

export const notFound: RequestHandler = (_req, res) => res.status(404).json({ error: "Not found" });

export const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof ZodError || err?.type === "entity.parse.failed")
    return res.status(400).json({ error: "Invalid request" });
  if (err?.type === "entity.too.large") return res.sendStatus(413);
  if (err instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2025", "P2034"].includes(err.code))
    return res.status(409).json({ error: "Conflicting change" });
  res.status(500).json({ error: "Internal server error" });
};
