import { z } from "zod";

export * from "./i18n.js";

export const roleSchema = z.enum(["USER", "ADMIN"]);
export type Role = z.infer<typeof roleSchema>;
export const taskStatusSchema = z.enum(["TODO", "IN_PROGRESS", "DONE", "EXCUSED"]);
export type TaskStatus = z.infer<typeof taskStatusSchema>;
export const donationTypeSchema = z.enum(["MOSQUE", "CHARITY", "FAMILY"]);
export const donationStatusSchema = z.enum(["DRAFT", "PLEDGED", "RECEIPT_SUBMITTED", "VERIFIED", "CANCELLED"]);
export type DonationStatus = z.infer<typeof donationStatusSchema>;

export const registerSchema = z.object({ name: z.string().min(2).max(80), email: z.string().email(), password: z.string().min(8).max(128) });
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(8).max(128) });
export const goalCreateSchema = z.object({ title: z.string().min(2).max(120), description: z.string().max(500).optional(), dueDate: z.coerce.date().optional() });
export const rewardCreateSchema = z.object({ achievementId: z.string().cuid(), idempotencyKey: z.string().min(8).max(100), points: z.number().int().positive().max(1000), note: z.string().max(240).optional() });
export const donationTransitionSchema = z.object({ status: donationStatusSchema, receiptUrl: z.string().url().optional() });

export type GoalDto = { id: string; title: string; description: string | null; progress: number; status: "ACTIVE" | "COMPLETED" | "ARCHIVED"; dueDate: string | null };
export type DashboardDto = { greeting: string; progress: { completedTasks: number; totalTasks: number; percentage: number }; habits: { name: string; streak: number; completedToday: boolean }[]; focusMinutes: number; rewardsPoints: number; recentSadaqah: { type: string; status: string; createdAt: string }[]; goals: GoalDto[] };
