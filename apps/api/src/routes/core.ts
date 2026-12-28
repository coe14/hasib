import { plans } from "./plans.js";
import { drafts } from "./drafts.js";
import { fail } from "../middleware/errors.js";
import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { Router } from "express";
import { donationCreateSchema, donationHistoryQuery, donationTransitionSchema, goalCreateSchema, taskCreateSchema, receiptUrlSchema, requestKeySchema, rewardCreateSchema } from "@hasib/shared";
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

function creationKey(kind: string, input: object) {
  return kind + ":" + createHash("sha256").update(JSON.stringify(input)).digest("hex");
}

const transitions: Record<string, string[]> = { DRAFT: ["PLEDGED", "CANCELLED"], PLEDGED: ["RECEIPT_SUBMITTED", "CANCELLED"], RECEIPT_SUBMITTED: ["VERIFIED", "REJECTED", "CANCELLED"], VERIFIED: [], REJECTED: [], CANCELLED: [] };
export function coreRouter(db: Db) {
  const router = Router();
  router.get("/health", (_req, res) => res.json({ ok: true, service: "hasib-api" }));
  router.use(requireAuth(db));
  router.use("/plans", plans(db));
  router.use("/reflection", drafts(db));
  router.get("/dashboard", async (req, res, next) => { try {
    const userId = req.user!.id; const [goals, habits, focus, rewards, sadaqah, grants] = await Promise.all([
      db.goal.findMany({ where: { userId }, include: { milestones: { include: { tasks: true } } }, orderBy: { createdAt: "desc" } }),
      db.habit.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, take: 5 }),
      db.focusSession.aggregate({ where: { userId }, _sum: { minutes: true } }),
      db.rewardLedger.aggregate({ where: { userId, reversedAt: null }, _sum: { points: true } }),
      db.donation.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 3, select: { type: true, status: true, createdAt: true } }),
      db.rewardLedger.findMany({ where: { userId, reversedAt: null }, select: { idempotencyKey: true } })
    ]);
    const tasks = goals.flatMap(goal => goal.milestones.flatMap(milestone =>
      milestone.tasks.map(task => ({ ...task, goalId: goal.id }))));
    const totalWeight = tasks.reduce((sum, task) => sum + task.weight, 0); const doneWeight = tasks.filter((task) => task.status === "DONE" || task.status === "EXCUSED").reduce((sum, task) => sum + task.weight, 0);
    const active = new Set(grants.map(grant => grant.idempotencyKey));
    return res.json({ userId, tasks: tasks.map(({ goalId, id, title, status }) => ({
      goalId, id, title, status, canUndo: status === "DONE" && active.has("task:" + id)
    })), greeting: "Make room for the next good step.", progress: { completedTasks: tasks.filter((t) => t.status === "DONE").length, totalTasks: tasks.length, percentage: totalWeight ? Math.round((doneWeight / totalWeight) * 100) : 0 }, habits, focusMinutes: focus._sum.minutes ?? 0, rewardsPoints: rewards._sum.points ?? 0, recentSadaqah: sadaqah, goals: goals.map((goal) => { const all = goal.milestones.flatMap((m) => m.tasks); const weight = all.reduce((s, t) => s + t.weight, 0); const done = all.filter((t) => t.status === "DONE" || t.status === "EXCUSED").reduce((s, t) => s + t.weight, 0); return { id: goal.id, title: goal.title, description: goal.description, progress: weight ? Math.round((done / weight) * 100) : 0, status: goal.status, dueDate: goal.dueDate?.toISOString() ?? null }; }) });
  } catch (error) { return next(error); } });

  router.get("/goals", async (req, res, next) => { try { return res.json(await db.goal.findMany({ where: { userId: req.user!.id }, include: { milestones: { include: { tasks: true } } }, orderBy: { createdAt: "desc" } })); } catch (error) { return next(error); } });
  router.post("/goals", async (req, res) => {
    const input = goalCreateSchema.parse(req.body);
    const userId = req.user!.id;
    const key = requestKeySchema.optional().parse(req.get("Idempotency-Key"));
    const goal = await db.$transaction(async tx => {
      if (key && await claim(tx, userId, key, creationKey("goal", input))) return null;
      const created = await tx.goal.create({ data: { ...input, userId } });
      await audit(tx, { actorId: userId, action: "GOAL_CREATED", entityType: "Goal", entityId: created.id });
      return created;
    });
    res.status(goal ? 201 : 200).json(goal ?? { idempotent: true });
  });

  router.post("/goals/:goalId/tasks", async (req, res) => {
    const { goalId } = req.params;
    const { title } = taskCreateSchema.parse(req.body);
    const userId = req.user!.id;
    const key = requestKeySchema.parse(req.get("Idempotency-Key"));
    const task = await db.$transaction(async tx => {
      if (await claim(tx, userId, key, creationKey("task", { goalId, title }))) return null;
      // Serialize first-task creation so a new goal gets exactly one initial milestone.
      await tx.$queryRaw`SELECT id FROM "Goal" WHERE id = ${goalId} AND "userId" = ${userId} FOR UPDATE`;
      const goal = await tx.goal.findFirst({ where: { id: goalId, userId },
        include: { milestones: { orderBy: [{ position: "asc" }, { id: "asc" }], take: 1 } } });
      if (!goal) throw new MutationError(404);
      if (goal.status !== "ACTIVE") throw new MutationError(409);
      const milestone = goal.milestones[0] ?? await tx.milestone.create({ data: { goalId, title: goal.title } });
      const created = await tx.task.create({ data: { milestoneId: milestone.id, title } });
      await audit(tx, { actorId: userId, action: "TASK_CREATED", entityType: "Task", entityId: created.id });
      return created;
    });
    res.status(task ? 201 : 200).json(task ?? { idempotent: true });
  });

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

  router.get("/donations", async (req, res) => {
    const { type, cursor } = donationHistoryQuery.parse(req.query);
    const where = { userId: req.user!.id, type };
    if (cursor && !await db.donation.findFirst({ where: { ...where, id: cursor }, select: { id: true } }))
      return fail(res, 404);
    const limit = 12;
    const rows = await db.donation.findMany({
      where, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1, ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      select: { id: true, type: true, status: true, createdAt: true,
        receipts: {
          select: { id: true, receiptUrl: true, createdAt: true },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }]
        }
      }
    });
    res.set("Cache-Control", "private, no-store").json({
      records: rows.slice(0, limit), next: rows.length > limit ? rows[limit - 1].id : null
    });
  });

  router.post("/donations", async (req, res) => {
    const input = donationCreateSchema.parse(req.body);
    const userId = req.user!.id;
    const key = requestKeySchema.optional().parse(req.get("Idempotency-Key"));
    const donation = await db.$transaction(async tx => {
      if (key && await claim(tx, userId, key, creationKey("donation", input))) return null;
      const entry = await tx.donation.create({ data: { userId, ...input } });
      await audit(tx, { actorId: userId, action: "DONATION_CREATED", entityType: "Donation", entityId: entry.id });
      return entry;
    });
    res.status(donation ? 201 : 200).json(donation ?? { idempotent: true });
  });
  router.post("/donations/:id/transition", async (req, res) => {
    const { status, receiptUrl } = donationTransitionSchema.parse(req.body);
    const actor = req.user!;
    const reviewing = status === "VERIFIED" || status === "REJECTED";
    if (reviewing && actor.role !== "ADMIN") return fail(res, 403);

    const result = await db.$transaction(async tx => {
      const replay = reviewing && await claim(tx, actor.id,
        requestKeySchema.parse(req.get("Idempotency-Key")), status + ":" + req.params.id);
      const donation = await tx.donation.findFirst({
        where: { id: req.params.id, ...(reviewing ? {} : { userId: actor.id }) },
        include: { receipts: { orderBy: { createdAt: "asc" } } }
      });
      if (!donation) throw new MutationError(404);
      if (reviewing && actor.id === donation.userId) throw new MutationError(403);
      if (replay && donation.status === status) return donation;
      if (!transitions[donation.status]?.includes(status) ||
          (status === "VERIFIED" && !receiptUrlSchema.safeParse(donation.receipts.at(-1)?.receiptUrl).success)) throw new MutationError(409);

      const updated = await tx.donation.update({
        where: { id: donation.id, userId: donation.userId, status: donation.status },
        data: { status, receipts: receiptUrl ? { create: { receiptUrl } } : undefined },
        include: { receipts: { orderBy: { createdAt: "asc" } } }
      });
      await audit(tx, { actorId: actor.id, action: "DONATION_TRANSITIONED",
        entityType: "Donation", entityId: donation.id, metadata: { from: donation.status, to: status } });
      return updated;
    });
    res.json(result);
  });

  router.get("/admin/queue", requireRole("ADMIN"), async (_req, res, next) => { try { return res.json(await db.adminQueueItem.findMany({ where: { status: "OPEN" }, orderBy: { createdAt: "asc" } })); } catch (error) { return next(error); } });
  return router;
}
