import { PrismaClient, DonationStatus, DonationType, Role, TaskStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
async function main() {
  const { NODE_ENV, ALLOW_DEV_SEED, SEED_USER_PASSWORD, SEED_ADMIN_PASSWORD, SEED_REFLECTION_URL } = process.env;
  if (NODE_ENV !== "development" || ALLOW_DEV_SEED !== "true" ||
      !["localhost", "127.0.0.1", "[::1]"].includes(new URL(process.env.DATABASE_URL ?? "").hostname))
    throw new Error("Seed requires explicit development opt-in and local PostgreSQL");
  if (!SEED_USER_PASSWORD || !SEED_ADMIN_PASSWORD || SEED_USER_PASSWORD === SEED_ADMIN_PASSWORD ||
      [SEED_USER_PASSWORD, SEED_ADMIN_PASSWORD].some(p => p.trim().length < 14 || bcrypt.truncates(p)))
    throw new Error("Provide distinct development passwords of 14 or more characters, up to 72 bytes");
  if (SEED_REFLECTION_URL && !/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(SEED_REFLECTION_URL))
    throw new Error("Expected a reviewed YouTube watch URL");
  const passwordHash = await bcrypt.hash(SEED_USER_PASSWORD, 12);
  const adminHash = await bcrypt.hash(SEED_ADMIN_PASSWORD, 12);
  const user = await prisma.user.upsert({ where: { email: "demo@hasib.app" }, update: { passwordHash }, create: { email: "demo@hasib.app", name: "Rehima", passwordHash, role: Role.USER, locale: "en" } });
  const admin = await prisma.user.upsert({ where: { email: "admin@hasib.app" }, update: { passwordHash: adminHash }, create: { email: "admin@hasib.app", name: "HASIB Admin", passwordHash: adminHash, role: Role.ADMIN, locale: "en" } });
  const goal = await prisma.goal.upsert({ where: { id: "seed-goal-reflection" }, update: {}, create: { id: "seed-goal-reflection", userId: user.id, title: "Make reflection a home", description: "Create a steady, kind rhythm for pausing and noticing.", dueDate: new Date("2027-01-15") } });
  const milestone = await prisma.milestone.upsert({ where: { id: "seed-milestone-week-one" }, update: {}, create: { id: "seed-milestone-week-one", goalId: goal.id, title: "A gentle first week", position: 1 } });
  await prisma.task.upsert({ where: { id: "seed-task-journal" }, update: {}, create: { id: "seed-task-journal", milestoneId: milestone.id, title: "Write a three-line evening note", status: TaskStatus.TODO, weight: 2 } });
  await prisma.task.upsert({ where: { id: "seed-task-focus" }, update: {}, create: { id: "seed-task-focus", milestoneId: milestone.id, title: "Protect one focused block", status: TaskStatus.TODO, weight: 1 } });
  await prisma.habit.createMany({ data: [{ userId: user.id, name: "Morning intention", streak: 6, completedToday: true }, { userId: user.id, name: "Evening muhasaba", streak: 3, completedToday: false } ], skipDuplicates: true });
  await prisma.achievement.upsert({
    where: { key: "task-completion" }, update: {},
    create: { key: "task-completion", title: "Task completed", description: "Complete a task.", points: 25 }
  });
  await prisma.donation.upsert({
    where: { id: "seed-charity-pledge" }, update: {},
    create: { id: "seed-charity-pledge", userId: user.id, type: DonationType.CHARITY, status: DonationStatus.PLEDGED }
  });
  if (SEED_REFLECTION_URL) {
    const reflection = {
      title: "Original reflection exercise", youtubeUrl: SEED_REFLECTION_URL,
      amharicTranslation: null, reflectionPrompt: "What would a hopeful next step look like today?"
    };
    await prisma.tadhkirah.upsert({ where: { id: "seed-tadhkirah-hope" },
      update: reflection, create: { id: "seed-tadhkirah-hope", ...reflection } });
  }
  await prisma.adminQueueItem.create({ data: { kind: "SEED_CHECK", payload: { actor: admin.email } } });
  console.log("HASIB seed complete", { user: user.email, admin: admin.email });
}
main().finally(() => prisma.$disconnect());
