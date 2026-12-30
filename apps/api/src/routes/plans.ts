import { Router } from "express";
import { dailyPlanSchema, planDaySchema } from "@hasib/shared";
import type { Db } from "../lib/prisma.js";
import { fail } from "../middleware/errors.js";

export function plans(db: Db) {
  const router = Router();
  const select = { revision: true, blocks: true };
  router.get("/:day", async (req, res) => {
    const userId_day = { userId: req.user!.id, day: planDaySchema.parse(req.params.day) };
    const plan = await db.dailyPlan.findUnique({ where: { userId_day }, select });
    res.set("Cache-Control", "no-store").json(plan ?? { revision: 0, blocks: [] });
  });
  router.post("/:day", async (req, res) => {
    const userId_day = { userId: req.user!.id, day: planDaySchema.parse(req.params.day) };
    const { revision, blocks } = dailyPlanSchema.parse(req.body);
    const next = { revision: revision + 1, blocks };
    // Retain the revision even when the last block is removed.
    const result = revision === 0
      ? await db.dailyPlan.createMany({ data: [{ ...userId_day, ...next }], skipDuplicates: true })
      : await db.dailyPlan.updateMany({ where: { ...userId_day, revision }, data: next });
    if (!result.count) {
      // PostgreSQL JSONB equality ignores key order on an exact retry.
      const replay = await db.dailyPlan.findFirst({
        where: { ...userId_day, revision: next.revision, blocks: { equals: blocks } },
        select: { revision: true }
      });
      if (!replay) return fail(res, 409);
    }
    res.set("Cache-Control", "no-store").json(next);
  });
  return router;
}
