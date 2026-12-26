import { z } from "zod";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const blockSchema = z.object({
  id: z.string().uuid(), title: z.string().trim().min(1).max(120), start: time, end: time
}).strict().refine(block => block.start < block.end);
export type Block = z.infer<typeof blockSchema>;

export function upsert(blocks: Block[], candidate: Block) {
  const parsed = blockSchema.safeParse(candidate);
  if (!parsed.success) return "badRange";
  const item = parsed.data;
  const others = blocks.filter(block => block.id !== item.id);
  if (others.some(block => block.start < item.end && block.end > item.start)) return "overlap";
  return [...others, item].sort((a, b) => a.start.localeCompare(b.start));
}
