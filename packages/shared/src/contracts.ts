import { z } from "zod";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const blockSchema = z.object({
  id: z.string().uuid(), title: z.string().trim().min(1).max(120), start: time, end: time
}).strict().refine(block => block.start < block.end);
export type Block = z.infer<typeof blockSchema>;

export const errorSchema = z.object({ code: z.string(), message: z.string(), requestId: z.string().uuid() });
export type ApiFailure = z.infer<typeof errorSchema>;

export const planDaySchema = z.string().date().refine(day => !day.startsWith("0000"));
export const dailyPlanSchema = z.object({
  revision: z.number().int().min(0).max(2147483646),
  blocks: blockSchema.array().max(1440).refine(blocks =>
    new Set(blocks.map(block => block.id.toLowerCase())).size === blocks.length &&
    blocks.every((block, i) => !i || blocks[i - 1].end <= block.start))
}).strict();
export type DailyPlan = z.infer<typeof dailyPlanSchema>;
