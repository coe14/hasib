import { useState } from "react";
import { translate, type DashboardDto, type Locale } from "@hasib/shared";
import { Expired, type WebSession } from "../lib/session.js";
import { Button, RequestError } from "./ui.js";

export function TaskActions({ tasks, session, locale, reload, expire }: {
  tasks: NonNullable<DashboardDto["tasks"]>; session: WebSession; locale: Locale;
  reload: () => Promise<unknown>; expire: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function change(id: string, undo: boolean) {
    setBusy(true);
    try {
      await session.changeTask(id, undo, crypto.randomUUID());
      await reload();
    } catch (error) {
      if (error instanceof Expired) expire();
      else setFailed(true);
    } finally { setBusy(false); }
  }

  return <>
    {tasks.map(task => (
      <div key={task.id} className="row habit">
        <bdi>{task.title}</bdi>
        {task.canUndo || task.status === "TODO" || task.status === "IN_PROGRESS"
          ? <Button disabled={busy || failed} onClick={() => change(task.id, task.canUndo)}>
              {translate(locale, task.canUndo ? "undo" : "complete")}
            </Button>
          : <span>{translate(locale, task.status)}</span>}
      </div>
    ))}
    {failed && <RequestError locale={locale} retry={() => void reload().then(() => setFailed(false))} />}
  </>;
}
