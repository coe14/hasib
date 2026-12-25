import { drafts } from "./drafts.js";
import { fail } from "../middleware/errors.js";
import type { Prisma } from "@prisma/client";
import { Router } from "express";
import { donationCreateSchema, donationTransitionSchema, goalCreateSchema, receiptUrlSchema, requestKeySchema, rewardCreateSchema } from "@hasib/shared";
import type { Db } from "../lib/prisma.js";
import { audit } from "../lib/audit.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

class MutationError extends Error {
  constructor(readonly status: number) { super(); }
}

// PostgreSQL waits on conflicting inserts. A failed mutation rolls back its key too.
async function claim(tx: Prisma.TransactionClient, actorId: string, key: string, operation: string) {
  const inserted = await tx.mutationKey.createMany({ data: [{ actorId, key, operation }], skipDuplicates: true });
  if (inserted.count) return false;
  const prior = await tx.mutationKey.findUnique({ where: { actorId_key: { actorId, key } } });
  if (prior?.operation !== operation) throw new MutationError(409);
  return true;
}

const transitions: Record<string, string[]> = { DRAFT: ["PLEDGED", "CANCELLED"], PLEDGED: ["RECEIPT_SUBMITTED", "CANCELLED"], RECEIPT_SUBMITTED: ["VERIFIED", "REJECTED", "CANCELLED"], VERIFIED: [], REJECTED: [], CANCELLED: [] };
export function coreRouter(db: Db) {
  const router = Router();
  router.get("/health", (_req, res) => res.json({ ok: true, service: "hasib-api" }));
  router.use(requireAuth(db));
  router.use("/reflection", drafts(db));
  router.get("/dashboard", async (req, res, next) => { try {
    const userId = req.user!.id; const [goals, tasks, habits, focus, rewards, sadaqah, grants] = await Promise.all([
      db.goal.findMany({ where: { userId }, include: { milestones: { include: { tasks: true } } }, orderBy: { createdAt: "desc" } }),
      db.task.findMany({ where: { milestone: { goal: { userId } } }, select: { id: true, title: true, status: true, weight: true } }),
      db.habit.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, take: 5 }),
      db.focusSession.aggregate({ where: { userId }, _sum: { minutes: true } }),
      db.rewardLedger.aggregate({ where: { userId, reversedAt: null }, _sum: { points: true } }),
      db.donation.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 3, select: { type: true, status: true, createdAt: true } }),
      db.rewardLedger.findMany({ where: { userId, reversedAt: null }, select: { idempotencyKey: true } })
    ]);
    const totalWeight = tasks.reduce((sum, task) => sum + task.weight, 0); const doneWeight = tasks.filter((task) => task.status === "DONE" || task.status === "EXCUSED").reduce((sum, task) => sum + task.weight, 0);
    const active = new Set(grants.map(grant => grant.idempotencyKey));
    return res.json({ userId, tasks: tasks.map(({ id, title, status }) => ({
      id, title, status, canUndo: status === "DONE" && active.has("task:" + id)
    })), greeting: "Make room for the next good step.", progress: { completedTasks: tasks.filter((t) => t.status === "DONE").length, totalTasks: tasks.length, percentage: totalWeight ? Math.round((doneWeight / totalWeight) * 100) : 0 }, habits, focusMinutes: focus._sum.minutes ?? 0, rewardsPoints: rewards._sum.points ?? 0, recentSadaqah: sadaqah, goals: goals.map((goal) => { const all = goal.milestones.flatMap((m) => m.tasks); const weight = all.reduce((s, t) => s + t.weight, 0); const done = all.filter((t) => t.status === "DONE" || t.status === "EXCUSED").reduce((s, t) => s + t.weight, 0); return { id: goal.id, title: goal.title, description: goal.description, progress: weight ? Math.round((done / weight) * 100) : 0, status: goal.status, dueDate: goal.dueDate?.toISOString() ?? null }; }) });
  } catch (error) { return next(error); } });

  router.get("/goals", async (req, res, next) => { try { return res.json(await db.goal.findMany({ where: { userId: req.user!.id }, include: { milestones: { include: { tasks: true } } }, orderBy: { createdAt: "desc" } })); } catch (error) { return next(error); } });
  router.post("/goals", async (req, res, next) => { try { const input = goalCreateSchema.parse(req.body); const goal = await db.goal.create({ data: { userId: req.user!.id, title: input.title, description: input.description, dueDate: input.dueDate } }); await audit(db, { actorId: req.user!.id, action: "GOAL_CREATED", entityType: "Goal", entityId: goal.id }); return res.status(201).json(goal); } catch (error) { return next(error); } });

  for (const undo of [false, true]) {
    router.post(undo ? "/rewards/undo" : "/rewards/ledger", async (req, res) => {
      const { taskId } = rewardCreateSchema.parse(req.body);
      const key = requestKeySchema.parse(req.get("Idempotency-Key"));
      const userId = req.user!.id;
      const idempotencyKey = "task:" + taskId;
      const result = await db.$transaction(async tx => {
        const replay = await claim(tx, userId, key, (undo ? "undo:" : "complete:") + taskId);
        await tx.$queryRaw`SELECT id FROM "Task" WHERE id = ${taskId} FOR UPDATE`;
        const owned = { id: taskId, milestone: { goal: { userId } } };
        const task = await tx.task.findFirst({ where: owned });
        if (!task) throw new MutationError(404);
        const entry = await tx.rewardLedger.findUnique({ where: { idempotencyKey } });
        if (entry && entry.userId !== userId) throw new MutationError(409);
        if (replay || (!undo && task.status === "DONE")) {
          if (!entry || Boolean(entry.reversedAt) !== undo || (task.status === "DONE") === undo)
            throw new MutationError(409);
          return { status: 200, body: { ...entry, idempotent: true } };
        }

        if (undo) {
          if (!entry || entry.reversedAt || task.status !== "DONE") throw new MutationError(409);
          await tx.task.update({ where: { ...owned, status: "DONE" },
            data: { status: entry.previousStatus, completedAt: null } });
          const body = await tx.rewardLedger.update({ where: { id: entry.id }, data: { reversedAt: new Date() } });
          await audit(tx, { actorId: userId, action: "REWARD_REVERSED", entityType: "RewardLedger",
            entityId: entry.id, metadata: { taskId, points: entry.points } });
          return { status: 200, body };
        }

        if (!["TODO", "IN_PROGRESS"].includes(task.status) || (entry && !entry.reversedAt))
          throw new MutationError(409);
        const achievement = await tx.achievement.findUnique({ where: { key: "task-completion" } });
        if (!achievement || achievement.points <= 0 || (entry && entry.achievementId !== achievement.id))
          throw new MutationError(409);
        const changed = await tx.task.updateMany({ where: { ...owned, status: task.status },
          data: { status: "DONE", completedAt: new Date() } });
        if (!changed.count) throw new MutationError(409);
        const body = entry
          ? await tx.rewardLedger.update({ where: { id: entry.id },
              data: { reversedAt: null, previousStatus: task.status } })
          : await tx.rewardLedger.create({ data: {
              userId, achievementId: achievement.id, idempotencyKey,
              points: achievement.points, previousStatus: task.status
            } });
        await audit(tx, { actorId: userId, action: entry ? "REWARD_RESTORED" : "REWARD_RECORDED",
          entityType: "RewardLedger", entityId: body.id, metadata: { taskId, points: body.points } });
        return { status: entry ? 200 : 201, body };
      });
      res.status(result.status).json(result.body);
    });
  }

  router.post("/donations", async (req, res, next) => { try { const body = donationCreateSchema.parse(req.body); const donation = await db.donation.create({ data: { userId: req.user!.id, type: body.type, note: body.note } }); await audit(db, { actorId: req.user!.id, action: "DONATION_CREATED", entityType: "Donation", entityId: donation.id }); return res.status(201).json(donation); } catch (error) { return next(error); } });
  router.post("/donations/:id/transition", async (req, res) => {
    const { status, receiptUrl } = donationTransitionSchema.parse(req.body);
    const actor = req.user!;
    const verifying = status === "VERIFIED" || status === "REJECTED";
    if (verifying && actor.role !== "ADMIN") return fail(res, 403);

    const result = await db.$transaction(async tx => {
      const replay = verifying && await claim(tx, actor.id,
        requestKeySchema.parse(req.get("Idempotency-Key")), status + ":" + req.params.id);
      const donation = await tx.donation.findFirst({
        where: { id: req.params.id, ...(verifying ? {} : { userId: actor.id }) },
        include: { receipts: { orderBy: { createdAt: "desc" }, take: 1 } }
      });
      if (!donation) throw new MutationError(404);
      if (verifying && actor.id === donation.userId) throw new MutationError(403);
      if (replay && donation.status === status) return { code: 200, updated: donation };
      if (!transitions[donation.status]?.includes(status) ||
          (status === "VERIFIED" && !receiptUrlSchema.safeParse(donation.receipts[0]?.receiptUrl).success)) throw new MutationError(409);

      const updated = await tx.donation.update({
        where: { id: donation.id, userId: donation.userId, status: donation.status },
        data: { status, receipts: receiptUrl ? { create: { receiptUrl } } : undefined },
        include: { receipts: { orderBy: { createdAt: "asc" } } }
      });
      await audit(tx, { actorId: actor.id, action: "DONATION_TRANSITIONED",
        entityType: "Donation", entityId: donation.id, metadata: { from: donation.status, to: status } });
      return { code: 200, updated };
    });
    if (!result.updated) return fail(res, result.code);
    res.json(result.updated);
  });

  router.get("/admin/queue", requireRole("ADMIN"), async (_req, res, next) => { try { return res.json(await db.adminQueueItem.findMany({ where: { status: "OPEN" }, orderBy: { createdAt: "asc" } })); } catch (error) { return next(error); } });
  return router;
}
