import { PrismaClient, DonationStatus, DonationType, Role, TaskStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
async function main() {
  const passwordHash = await bcrypt.hash("ChangeMe123!", 12);
  const user = await prisma.user.upsert({ where: { email: "demo@hasib.app" }, update: {}, create: { email: "demo@hasib.app", name: "Rehima", passwordHash, role: Role.USER, locale: "en" } });
  const admin = await prisma.user.upsert({ where: { email: "admin@hasib.app" }, update: {}, create: { email: "admin@hasib.app", name: "HASIB Admin", passwordHash, role: Role.ADMIN, locale: "en" } });
  const goal = await prisma.goal.upsert({ where: { id: "seed-goal-reflection" }, update: {}, create: { id: "seed-goal-reflection", userId: user.id, title: "Make reflection a home", description: "Create a steady, kind rhythm for pausing and noticing.", dueDate: new Date("2027-01-15") } });
  const milestone = await prisma.milestone.upsert({ where: { id: "seed-milestone-week-one" }, update: {}, create: { id: "seed-milestone-week-one", goalId: goal.id, title: "A gentle first week", position: 1 } });
  await prisma.task.upsert({ where: { id: "seed-task-journal" }, update: { status: TaskStatus.DONE }, create: { id: "seed-task-journal", milestoneId: milestone.id, title: "Write a three-line evening note", status: TaskStatus.DONE, weight: 2, completedAt: new Date() } });
  await prisma.task.upsert({ where: { id: "seed-task-focus" }, update: {}, create: { id: "seed-task-focus", milestoneId: milestone.id, title: "Protect one focused block", status: TaskStatus.TODO, weight: 1 } });
  await prisma.habit.createMany({ data: [{ userId: user.id, name: "Morning intention", streak: 6, completedToday: true }, { userId: user.id, name: "Evening muhasaba", streak: 3, completedToday: false } ], skipDuplicates: true });
  const achievement = await prisma.achievement.upsert({ where: { key: "first-reflection" }, update: {}, create: { key: "first-reflection", title: "First reflection", description: "Complete your first journal entry.", points: 25 } });
  await prisma.rewardLedger.upsert({ where: { idempotencyKey: "seed-first-reflection" }, update: {}, create: { userId: user.id, achievementId: achievement.id, idempotencyKey: "seed-first-reflection", points: 25, note: "A beginning worth noticing." } });
  const donation = await prisma.donation.findFirst({ where: { userId: user.id, note: "Seed non-custodial receipt" } });
  if (!donation) await prisma.donation.create({ data: { userId: user.id, type: DonationType.CHARITY, status: DonationStatus.VERIFIED, note: "Seed non-custodial receipt", receipts: { create: { receiptUrl: "https://example.org/receipt/hasib-demo" } } } });
  await prisma.tadhkirah.upsert({ where: { id: "seed-tadhkirah-hope" }, update: {}, create: { id: "seed-tadhkirah-hope", title: "Hope is a practice", youtubeUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", amharicTranslation: "ተስፋ የሚለማመድ ነገር ነው።", reflectionPrompt: "What would a hopeful next step look like today?" } });
  await prisma.adminQueueItem.create({ data: { kind: "SEED_CHECK", payload: { actor: admin.email } } });
  console.log("HASIB seed complete", { user: user.email, admin: admin.email });
}
main().finally(() => prisma.$disconnect());
