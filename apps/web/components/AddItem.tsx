import { useId, useRef, useState, type FormEvent } from "react";
import { goalCreateSchema, taskCreateSchema, translate, type Locale } from "@hasib/shared";
import { Conflict, Expired, type WebSession } from "../lib/session.js";
import { Button } from "./ui.js";

export function AddItem({ session, locale, goalId, reload, expire }: {
  session: WebSession; locale: Locale; goalId?: string;
  reload: () => Promise<unknown>; expire: () => void;
}) {
  const errorId = useId();
  const [title, setTitle] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const attempt = useRef<{ title: string; key: string } | null>(null);
  const t = (key: string) => translate(locale, key);
  const action = t(goalId ? "addTask" : "addGoal");

  function close() {
    setOpen(false);
    setTitle("");
    setError("");
    attempt.current = null;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const input = (goalId ? taskCreateSchema : goalCreateSchema).safeParse({ title });
    if (!input.success) return setError("titleHint");
    setBusy(true);
    setError("");
    try {
      if (attempt.current?.title !== input.data.title)
        attempt.current = { title: input.data.title, key: crypto.randomUUID() };
      await session.createItem(input.data.title, attempt.current.key, goalId);
      await reload();
      close();
    } catch (problem) {
      if (problem instanceof Expired) expire();
      else setError(problem instanceof Conflict ? "conflict" : "saveFailed");
    } finally { setBusy(false); }
  }

  return open ? (
    <form className="add-item" onSubmit={submit}>
      <label>{t(goalId ? "taskTitle" : "goalTitle")}
        <input name="title" aria-required="true" aria-invalid={error === "titleHint"}
          aria-describedby={error ? errorId : undefined} autoFocus dir="auto" maxLength={120} disabled={busy}
          value={title} onChange={e => { setTitle(e.target.value); setError(""); }} />
      </label>
      {error && <div role="alert" id={errorId}>{t(error)}</div>}
      <div className="row">
        <Button type="submit" disabled={busy}>{busy ? t("saving") : action}</Button>
        <Button className="link" disabled={busy} onClick={close}>{t("cancel")}</Button>
      </div>
    </form>
  ) : <Button className="link add" onClick={() => setOpen(true)}>{action}</Button>;
}
