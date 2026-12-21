import { Router } from "express";
import { donationTransitionSchema, goalCreateSchema, rewardCreateSchema } from "@hasib/shared";
import type { Db } from "../lib/prisma.js";
import { audit } from "../lib/audit.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const transitions: Record<string, string[]> = { DRAFT: ["PLEDGED", "CANCELLED"], PLEDGED: ["RECEIPT_SUBMITTED", "CANCELLED"], RECEIPT_SUBMITTED: ["VERIFIED", "CANCELLED"], VERIFIED: [], CANCELLED: [] };
export function coreRouter(db: Db) {
  const router = Router();
  router.get("/health", (_req, res) => res.json({ ok: true, service: "hasib-api" }));
  router.use(requireAuth);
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

  router.post("/rewards/ledger", async (req, res, next) => { try { const input = rewardCreateSchema.parse(req.body); const existing = await db.rewardLedger.findUnique({ where: { idempotencyKey: input.idempotencyKey } }); if (existing) return res.status(200).json({ ...existing, idempotent: true }); const achievement = await db.achievement.findUnique({ where: { id: input.achievementId } }); if (!achievement) return res.status(404).json({ error: "Achievement not found" }); const entry = await db.rewardLedger.create({ data: { userId: req.user!.id, achievementId: input.achievementId, idempotencyKey: input.idempotencyKey, points: input.points, note: input.note } }); await audit(db, { actorId: req.user!.id, action: "REWARD_RECORDED", entityType: "RewardLedger", entityId: entry.id, metadata: { idempotencyKey: input.idempotencyKey } }); return res.status(201).json(entry); } catch (error) { return next(error); } });

  router.post("/donations", async (req, res, next) => { try { const body = req.body as { type?: "MOSQUE" | "CHARITY" | "FAMILY"; note?: string }; if (!body.type || !["MOSQUE", "CHARITY", "FAMILY"].includes(body.type)) return res.status(400).json({ error: "type must be MOSQUE, CHARITY, or FAMILY" }); const donation = await db.donation.create({ data: { userId: req.user!.id, type: body.type, note: body.note } }); await audit(db, { actorId: req.user!.id, action: "DONATION_CREATED", entityType: "Donation", entityId: donation.id }); return res.status(201).json(donation); } catch (error) { return next(error); } });
  router.post("/donations/:id/transition", async (req, res, next) => { try { const input = donationTransitionSchema.parse(req.body); const donation = await db.donation.findFirst({ where: { id: req.params.id, userId: req.user!.id } }); if (!donation) return res.status(404).json({ error: "Donation not found" }); if (!transitions[donation.status]?.includes(input.status)) return res.status(409).json({ error: `Cannot move donation from ${donation.status} to ${input.status}` }); const updated = await db.donation.update({ where: { id: donation.id }, data: { status: input.status, receipts: input.receiptUrl ? { create: { receiptUrl: input.receiptUrl } } : undefined }, include: { receipts: true } }); await audit(db, { actorId: req.user!.id, action: "DONATION_TRANSITIONED", entityType: "Donation", entityId: donation.id, metadata: { from: donation.status, to: input.status } }); return res.json(updated); } catch (error) { return next(error); } });

  router.get("/admin/queue", requireRole("ADMIN"), async (_req, res, next) => { try { return res.json(await db.adminQueueItem.findMany({ where: { status: "OPEN" }, orderBy: { createdAt: "asc" } })); } catch (error) { return next(error); } });
  return router;
}
