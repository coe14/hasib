import { useEffect, useState } from "react";
import type { DailyPlan } from "@hasib/shared";
import { blockSchema, upsert, type Block } from "../../lib/blocks.js";
import { readPlan, writePlan } from "../../lib/planStore.js";
import { Expired, type WebSession } from "../../lib/session.js";

// The editor is keyed by account and calendar day. Only previews use tab storage.
export function usePlan(key: string, day: string, session: WebSession | null, expire: () => void) {
  const [initial] = useState(() => blockSchema.array().safeParse(session ? [] : readPlan(key)));
  const [plan, setPlan] = useState<DailyPlan>({ revision: 0, blocks: initial.data ?? [] });
  const [removed, setRemoved] = useState<Block>();
  const [warning, setWarning] = useState(!initial.success);
  const [error, setError] = useState<"overlap" | "badRange">();
  const [failure, setFailure] = useState<Error>();
  const [loading, setLoading] = useState(!!session);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!session) return;
    let active = true;
    session.plan(day).then(current => {
      if (active) setPlan(current);
    }).catch(reason => {
      if (active) setFailure(reason);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [day, session, attempt]);

  useEffect(() => {
    if (failure instanceof Expired) expire();
  }, [failure, expire]);

  async function update(blocks: Block[]) {
    setError(undefined);
    if (!session) {
      setPlan({ revision: 0, blocks });
      setWarning(!writePlan(key, blocks));
      return true;
    }
    setSaving(true);
    try {
      setPlan(await session.plan(day, { revision: plan.revision, blocks }));
      return true;
    } catch (reason) {
      setFailure(reason instanceof Error ? reason : new Error());
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function save(block: Block) {
    const next = upsert(plan.blocks, block);
    if (typeof next === "string") {
      setError(next);
      return false;
    }
    if (!await update(next)) return false;
    if (removed?.id === block.id) setRemoved(undefined);
    return true;
  }

  async function remove(block: Block) {
    if (await update(plan.blocks.filter(item => item.id !== block.id))) setRemoved(block);
  }

  function reload() {
    setLoading(true);
    setFailure(undefined);
    setRemoved(undefined);
    setAttempt(value => value + 1);
  }

  return { blocks: plan.blocks, removed, save, remove, warning, error, loading, saving,
    failure, reload, clearError: () => setError(undefined) };
}
