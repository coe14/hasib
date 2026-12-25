import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { loginSchema, registerSchema } from "@hasib/shared";
import { issueTokens, tokenHash } from "../lib/auth.js";
import type { Db } from "../lib/prisma.js";

const refreshSchema = z.object({ refreshToken: z.string().regex(/^[0-9a-f]{64}$/) });

export function authRouter(db: Db) {
  const router = Router();
  router.post("/register", async (req, res) => {
    const { name, email, password } = registerSchema.parse(req.body);
    if (bcrypt.truncates(password)) return res.sendStatus(400);
    const passwordHash = await bcrypt.hash(password, 12);
    const tokens = await db.$transaction(async tx => {
      const user = await tx.user.create({ data: { name, email: email.toLowerCase(), passwordHash } });
      return issueTokens(tx, user);
    });
    res.status(201).json(tokens);
  });

  router.post("/login", async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const user = await db.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user || bcrypt.truncates(password) || !await bcrypt.compare(password, user.passwordHash))
      return res.status(401).json({ error: "Invalid credentials" });
    res.json(await issueTokens(db, user));
  });

  for (const action of ["refresh", "logout"]) {
    router.post("/" + action, async (req, res) => {
      const { refreshToken } = refreshSchema.parse(req.body);
      const tokens = await db.$transaction(async tx => {
        const where = { tokenHash: tokenHash(refreshToken) };
        const current = await tx.refreshToken.findUnique({ where });
        if (!current) return null;
        const { userId, familyId } = current;
        // Serialize even when replay and rotation target different generations.
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
        const now = new Date();
        if (action === "refresh") {
          const consumed = await tx.refreshToken.updateMany({
            where: { ...where, revokedAt: null, expiresAt: { gt: now } }, data: { revokedAt: now }
          });
          if (consumed.count) return issueTokens(tx, { id: userId }, familyId);
        }
        await tx.refreshToken.updateMany({
          where: { familyId, userId, revokedAt: null }, data: { revokedAt: now }
        });
        return null;
      });
      if (action === "logout") return res.sendStatus(204);
      if (!tokens) return res.sendStatus(401);
      res.json(tokens);
    });
  }
  return router;
}
