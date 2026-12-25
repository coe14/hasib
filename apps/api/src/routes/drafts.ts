import { Router } from "express";
import { draftSchema } from "@hasib/shared";
import type { Db } from "../lib/prisma.js";
import { fail } from "../middleware/errors.js";

// Mounted after requireAuth. No personal writing is copied into audit metadata.
export function drafts(db: Db) {
  const router = Router();
  const select = { content: true, revision: true };
  router.get("/", async (req, res) => {
    const current = await db.reflectionDraft.findUnique({ where: { userId: req.user!.id }, select });
    res.set("Cache-Control", "no-store").json(current ?? { content: "", revision: 0 });
  });
  router.post("/", async (req, res) => {
    const userId = req.user!.id;
    const { content, revision } = draftSchema.parse(req.body);
    const next = { content, revision: revision + 1 };
    const result = revision === 0
      ? await db.reflectionDraft.createMany({ data: [{ userId, ...next }], skipDuplicates: true })
      : await db.reflectionDraft.updateMany({ where: { userId, revision }, data: next });
    if (!result.count) {
      // A lost response can be safely retried if this exact version already landed.
      const current = await db.reflectionDraft.findUnique({ where: { userId }, select });
      if (current?.content !== content || current.revision !== next.revision) return fail(res, 409);
    }
    res.set("Cache-Control", "no-store").json(next);
  });
  return router;
}
