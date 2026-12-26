import { useRef, useState } from "react";
import { Expired, type WebSession } from "../lib/session.js";
import { canComplete, type Task } from "../lib/taskState.js";

export function useTaskChange(session: WebSession | null, reload: () => Promise<unknown>, expire: () => void) {
  const locked = useRef(false);
  const [pending, setPending] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [last, setLast] = useState<string>();

  async function change(task: Task) {
    if (!session || locked.current || failed || (!task.canUndo && !canComplete(task))) return;
    locked.current = true;
    setPending(task.id);
    try {
      await session.changeTask(task.id, task.canUndo, crypto.randomUUID());
      await reload();
      setLast(task.canUndo ? undefined : task.id);
    } catch (error) {
      if (error instanceof Expired) expire();
      else setFailed(true);
    } finally {
      setPending(undefined);
      locked.current = false;
    }
  }

  // Resolve an uncertain write from server state before allowing a new action.
  async function reconcile() {
    try { await reload(); setFailed(false); }
    catch (error) { if (error instanceof Expired) expire(); }
  }

  return { change, pending, failed, last, reconcile };
}

export type TaskChange = ReturnType<typeof useTaskChange>;
