import { z } from "zod";

export * from "./i18n.js";

export const roleSchema = z.enum(["USER", "ADMIN"]);
export type Role = z.infer<typeof roleSchema>;
export const taskStatusSchema = z.enum(["TODO", "IN_PROGRESS", "DONE", "EXCUSED"]);
export type TaskStatus = z.infer<typeof taskStatusSchema>;
export const donationTypeSchema = z.enum(["MOSQUE", "CHARITY", "FAMILY"]);
export const donationStatusSchema = z.enum(["DRAFT", "PLEDGED", "RECEIPT_SUBMITTED", "VERIFIED", "REJECTED", "CANCELLED"]);
export type DonationStatus = z.infer<typeof donationStatusSchema>;

export const registerSchema = z.object({ name: z.string().min(2).max(80), email: z.string().email(), password: z.string().min(8).max(128) });
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(8).max(128) });
export const taskCreateSchema = z.object({ title: z.string().trim().min(2).max(120) }).strict();
export const goalCreateSchema = taskCreateSchema.extend({ description: z.string().max(500).optional(), dueDate: z.coerce.date().optional() });
export const requestKeySchema = z.string().regex(/^[A-Za-z0-9._:-]{1,160}$/);
export const draftSchema = z.object({
  content: z.string().max(20000), revision: z.number().int().min(0).max(2147483646)
}).strict();
export type ReflectionDraft = z.infer<typeof draftSchema>;
export const errorSchema = z.object({ code: z.string(), message: z.string(), requestId: z.string().uuid() });
export type ApiFailure = z.infer<typeof errorSchema>;
export const refreshSchema = z.object({ refreshToken: z.string().regex(/^[0-9a-f]{64}$/) });
export const rewardCreateSchema = z.object({
  taskId: z.string().min(1).max(128)
}).strict();
export const donationCreateSchema = z.object({
  type: donationTypeSchema, note: z.string().max(500).optional()
}).strict();
export const receiptUrlSchema = z.string().max(2048).url().regex(/^https:\/\/[^/\\\s]/i);
export const donationTransitionSchema = z.object({
  status: donationStatusSchema,
  receiptUrl: receiptUrlSchema.optional()
}).strict().refine(input => (input.status === "RECEIPT_SUBMITTED") === !!input.receiptUrl);

export type GoalDto = { id: string; title: string; description: string | null; progress: number; status: "ACTIVE" | "COMPLETED" | "ARCHIVED"; dueDate: string | null };
export type DashboardDto = { userId?: string; tasks?: { goalId: string; id: string; title: string; status: TaskStatus; canUndo: boolean }[]; greeting: string; progress: { completedTasks: number; totalTasks: number; percentage: number }; habits: { name: string; streak: number; completedToday: boolean }[]; focusMinutes: number; rewardsPoints: number; recentSadaqah: { type: DonationDto["type"]; status: DonationStatus; createdAt: string }[]; goals: GoalDto[] };

export type SessionDto = { accessToken: string; refreshToken: string };
export type GoalDetailDto = Pick<GoalDto, "id" | "title" | "status"> & {
  milestones: { id: string; title: string; tasks: { id: string; title: string; status: TaskStatus }[] }[];
};
export type DonationDto = {
  id: string;
  type: z.infer<typeof donationTypeSchema>;
  status: DonationStatus;
  receipts?: { id: string; receiptUrl: string; createdAt: string }[];
};

export const donationHistoryQuery = z.object({
  type: donationTypeSchema.optional(),
  cursor: z.string().min(1).max(128).optional()
}).strict();

export type DonationRecord = Required<DonationDto> & { createdAt: string };
export type DonationHistory = { records: DonationRecord[]; next: string | null };
