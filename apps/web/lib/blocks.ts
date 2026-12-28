import { blockSchema, type Block } from "@hasib/shared/contracts";
export { blockSchema, type Block };

export function upsert(blocks: Block[], candidate: Block) {
  const parsed = blockSchema.safeParse(candidate);
  if (!parsed.success) return "badRange";
  const item = parsed.data;
  const others = blocks.filter(block => block.id !== item.id);
  if (others.some(block => block.start < item.end && block.end > item.start)) return "overlap";
  return [...others, item].sort((a, b) => a.start.localeCompare(b.start));
}
