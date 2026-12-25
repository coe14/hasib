import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import type { Db } from "./lib/prisma.js";
import { prisma } from "./lib/prisma.js";
import { authRouter } from "./routes/auth.js";
import { coreRouter } from "./routes/core.js";
import { correlate, fail, errorHandler, notFound } from "./middleware/errors.js";

export function createApp(db: Db = prisma) {
  const app = express();
  app.use(correlate);
  app.disable("x-powered-by");
  app.use(helmet({ contentSecurityPolicy: false }));
  const origins = (process.env.WEB_ORIGIN ?? "").split(",").map(origin => origin.trim()).filter(Boolean);
  app.use(cors({ origin: origins }));
  app.use(express.json({ limit: "1mb" }));
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 120, standardHeaders: "draft-8", legacyHeaders: false,
    handler: (_req, res) => fail(res, 429) }));
  app.use("/api/auth", authRouter(db));
  app.use("/api", coreRouter(db));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
