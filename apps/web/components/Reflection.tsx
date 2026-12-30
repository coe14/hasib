import { useId, useEffect, useRef, useState } from "react";
import { draftSchema, translate, type Locale, type ReflectionDraft } from "@hasib/shared";
import { Conflict, Expired, type WebSession } from "../lib/session.js";

type State = "sync" | "saving" | "pending" | "saved" | "draftConflict";

export function Reflection({ session, userId, locale, expire }: {
  session: WebSession; userId: string; locale: Locale; expire: () => void;
}) {
  const statusId = useId();
  const key = "hasib.draft." + userId;
  const t = (name: string) => translate(locale, name);
  const [draft, setDraft] = useState<ReflectionDraft>();
  const [state, setState] = useState<State>("sync");
  const [reload, setReload] = useState(0);
  const current = useRef<ReflectionDraft | undefined>(undefined);
  const mounted = useRef(false);
  const failures = useRef(0);
  const writing = useRef(false);
  const discard = useRef(false);

  function remember(value: ReflectionDraft) {
    current.current = value;
    setDraft(value);
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* Server save still runs. */ }
    setState("saving");
  }

  useEffect(() => {
    mounted.current = true;
    let active = true;
    session.reflection().then(remote => {
      if (!active) return;
      failures.current = 0;
      let local;
      try { local = draftSchema.safeParse(JSON.parse(sessionStorage.getItem(key) ?? "null")).data; }
      catch { /* Invalid or unavailable browser storage. */ }
      if (!discard.current && local && local.content !== remote.content) {
        remember(local);
        if (local.revision !== remote.revision) setState("draftConflict");
      } else {
        current.current = remote;
        setDraft(remote);
        setState("saved");
        try { sessionStorage.removeItem(key); } catch {}
      }
      discard.current = false;
    }).catch(error => {
      if (!active) return;
      if (error instanceof Expired) expire();
      else setState(discard.current ? "draftConflict" : "pending");
    });
    return () => { active = false; mounted.current = false; };
  }, [session, key, reload]);

  useEffect(() => {
    if (!draft || state !== "saving" || writing.current) return;
    const timer = setTimeout(async () => {
      writing.current = true;
      try {
        const saved = await session.reflection(draft);
        if (!mounted.current) return;
        failures.current = 0;
        if (current.current?.content !== saved.content) {
          remember({ ...saved, content: current.current!.content });
        } else {
          current.current = saved;
          setDraft(saved);
          setState("saved");
          try { sessionStorage.removeItem(key); } catch {}
        }
      } catch (error) {
        if (!mounted.current) return;
        if (error instanceof Expired) expire();
        else setState(error instanceof Conflict ? "draftConflict" : "pending");
      } finally { writing.current = false; }
    }, 500);
    return () => clearTimeout(timer);
  }, [draft, state, session]);

  function retry() {
    if (draft && state !== "draftConflict") setState("saving");
    else {
      discard.current = state === "draftConflict";
      setState("sync");
      setReload(n => n + 1);
    }
  }

  useEffect(() => {
    if (state !== "pending") return;
    const delay = Math.min(30000, 2000 * 2 ** failures.current++);
    const timer = setTimeout(retry, delay);
    window.addEventListener("online", retry);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", retry);
    };
  }, [state, draft]);

  return <div className="reflection">
    <label>{t("reflection")}
      <textarea aria-describedby={statusId} dir="auto" rows={6} maxLength={20000} disabled={!draft}
        readOnly={state === "draftConflict" || state === "sync"}
        value={draft?.content ?? ""}
        onChange={event => draft && remember({ ...draft, content: event.target.value })} />
    </label>
    <small id={statusId} role="status">{t(state === "pending" ? "syncPending" : state)}</small>
    {(state === "pending" || state === "draftConflict") &&
      <button onClick={retry}>{t(state === "pending" ? "refresh" : "latest")}</button>}
  </div>;
}
