import { fail } from "../middleware/errors.js";
import { Router } from "express";
import { donationCreateSchema, donationTransitionSchema, goalCreateSchema, receiptUrlSchema, rewardCreateSchema } from "@hasib/shared";
import type { Db } from "../lib/prisma.js";
import { audit } from "../lib/audit.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const transitions: Record<string, string[]> = { DRAFT: ["PLEDGED", "CANCELLED"], PLEDGED: ["RECEIPT_SUBMITTED", "CANCELLED"], RECEIPT_SUBMITTED: ["VERIFIED", "CANCELLED"], VERIFIED: [], CANCELLED: [] };
export function coreRouter(db: Db) {
  const router = Router();
  router.get("/health", (_req, res) => res.json({ ok: true, service: "hasib-api" }));
  router.use(requireAuth(db));
  router.get("/dashboard", async (req, res, next) => { try {
    const userId = req.user!.id; const [goals, tasks, habits, focus, rewards, sadaqah] = await Promise.all([
      db.goal.findMany({ where: { userId }, include: { milestones: { include: { tasks: true } } }, orderBy: { createdAt: "desc" } }),
      db.task.findMany({ where: { milestone: { goal: { userId } } }, select: { status: true, weight: true } }),
      db.habit.findMany({ where: { userId }, orderBy: { createdAt: "asc" }, take: 5 }),
      db.focusSession.aggregate({ where: { userId }, _sum: { minutes: true } }),
      db.rewardLedger.aggregate({ where: { userId }, _sum: { points: true } }),
      db.donation.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 3, select: { type: true, status: true, createdAt: true } })
    ]);
    const totalWeight = tasks.reduce((sum, task) => sum + task.weight, 0); const doneWeight = tasks.filter((task) => task.status === "DONE" || task.status === "EXCUSED").reduce((sum, task) => sum + task.weight, 0);
    return res.json({ greeting: "Make room for the next good step.", progress: { completedTasks: tasks.filter((t) => t.status === "DONE").length, totalTasks: tasks.length, percentage: totalWeight ? Math.round((doneWeight / totalWeight) * 100) : 0 }, habits, focusMinutes: focus._sum.minutes ?? 0, rewardsPoints: rewards._sum.points ?? 0, recentSadaqah: sadaqah, goals: goals.map((goal) => { const all = goal.milestones.flatMap((m) => m.tasks); const weight = all.reduce((s, t) => s + t.weight, 0); const done = all.filter((t) => t.status === "DONE" || t.status === "EXCUSED").reduce((s, t) => s + t.weight, 0); return { id: goal.id, title: goal.title, description: goal.description, progress: weight ? Math.round((done / weight) * 100) : 0, status: goal.status, dueDate: goal.dueDate?.toISOString() ?? null }; }) });
  } catch (error) { return next(error); } });

  router.get("/goals", async (req, res, next) => { try { return res.json(await db.goal.findMany({ where: { userId: req.user!.id }, include: { milestones: { include: { tasks: true } } }, orderBy: { createdAt: "desc" } })); } catch (error) { return next(error); } });
  router.post("/goals", async (req, res, next) => { try { const input = goalCreateSchema.parse(req.body); const goal = await db.goal.create({ data: { userId: req.user!.id, title: input.title, description: input.description, dueDate: input.dueDate } }); await audit(db, { actorId: req.user!.id, action: "GOAL_CREATED", entityType: "Goal", entityId: goal.id }); return res.status(201).json(goal); } catch (error) { return next(error); } });

  // A task is a single completion opportunity. Only a successful state change earns points.
  router.post("/rewards/ledger", async (req, res) => {
    const { taskId } = rewardCreateSchema.parse(req.body);
    const userId = req.user!.id;
    const idempotencyKey = "task:" + taskId;
    const result = await db.$transaction(async tx => {
      const owned = { id: taskId, milestone: { goal: { userId } } };
      const task = await tx.task.findFirst({ where: owned });
      if (!task) return { status: 404, body: { error: "Task not found" } };
      const achievement = await tx.achievement.findUnique({ where: { key: "task-completion" } });
      if (!achievement || achievement.points <= 0)
        return { status: 409, body: { error: "Task reward unavailable" } };

      const changed = await tx.task.updateMany({
        where: { ...owned, status: { in: ["TODO", "IN_PROGRESS"] } },
        data: { status: "DONE", completedAt: new Date() }
      });
      if (!changed.count) {
        const entry = await tx.rewardLedger.findUnique({ where: { idempotencyKey } });
        if (entry?.userId === userId && entry.achievementId === achievement.id &&
            await tx.task.findFirst({ where: { ...owned, status: "DONE" } }))
          return { status: 200, body: { ...entry, idempotent: true } };
        return { status: 409, body: { error: "Task is not eligible" } };
      }
      const entry = await tx.rewardLedger.create({ data: {
        userId, achievementId: achievement.id, idempotencyKey, points: achievement.points
      } });
      await audit(tx, { actorId: userId, action: "REWARD_RECORDED", entityType: "RewardLedger",
        entityId: entry.id, metadata: { taskId, points: entry.points } });
      return { status: 201, body: entry };
    });
    if (result.status >= 400) return fail(res, result.status);
    res.status(result.status).json(result.body);
  });

  router.post("/donations", async (req, res, next) => { try { const body = donationCreateSchema.parse(req.body); const donation = await db.donation.create({ data: { userId: req.user!.id, type: body.type, note: body.note } }); await audit(db, { actorId: req.user!.id, action: "DONATION_CREATED", entityType: "Donation", entityId: donation.id }); return res.status(201).json(donation); } catch (error) { return next(error); } });
  router.post("/donations/:id/transition", async (req, res) => {
    const { status, receiptUrl } = donationTransitionSchema.parse(req.body);
    const actor = req.user!;
    const verifying = status === "VERIFIED";
    if (verifying && actor.role !== "ADMIN") return fail(res, 403);

    const result = await db.$transaction(async tx => {
      const donation = await tx.donation.findFirst({
        where: { id: req.params.id, ...(verifying ? {} : { userId: actor.id }) },
        include: { receipts: { orderBy: { createdAt: "desc" }, take: 1 } }
      });
      if (!donation) return { code: 404 };
      if (verifying && actor.id === donation.userId) return { code: 403 };
      if (!transitions[donation.status]?.includes(status) ||
          (verifying && !receiptUrlSchema.safeParse(donation.receipts[0]?.receiptUrl).success)) return { code: 409 };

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
