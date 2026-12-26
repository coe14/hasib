import { useState } from "react";
import { blockSchema, upsert, type Block } from "../../lib/blocks.js";
import { readPlan, writePlan } from "../../lib/planStore.js";

// The parent keys this editor by owner and date so draft state cannot cross days.
export function usePlan(key: string) {
  const [initial] = useState(() => blockSchema.array().safeParse(readPlan(key)));
  const [blocks, setBlocks] = useState<Block[]>(initial.data ?? []);
  const [removed, setRemoved] = useState<Block>();
  const [warning, setWarning] = useState(!initial.success);
  const [error, setError] = useState<"overlap" | "badRange">();

  function update(next: Block[]) {
    setBlocks(next);
    setError(undefined);
    setWarning(!writePlan(key, next));
  }

  function save(block: Block) {
    const next = upsert(blocks, block);
    if (typeof next === "string") {
      setError(next);
      return false;
    }
    update(next);
    if (removed?.id === block.id) setRemoved(undefined);
    return true;
  }

  function remove(block: Block) {
    setRemoved(block);
    update(blocks.filter(item => item.id !== block.id));
  }

  return { blocks, removed, save, remove, warning, error, clearError: () => setError(undefined) };
}
