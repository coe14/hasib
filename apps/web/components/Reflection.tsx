import { useEffect, useRef, useState } from "react";
import { draftSchema, translate, type Locale, type ReflectionDraft } from "@hasib/shared";
import { Conflict, Expired, type WebSession } from "../lib/session.js";

type State = "sync" | "saving" | "pending" | "saved" | "draftConflict";

export function Reflection({ session, userId, locale, expire }: {
  session: WebSession; userId: string; locale: Locale; expire: () => void;
}) {
  const key = "hasib.draft." + userId;
  const t = (name: string) => translate(locale, name);
  const [draft, setDraft] = useState<ReflectionDraft>();
  const [state, setState] = useState<State>("sync");
  const [reload, setReload] = useState(0);
  const current = useRef<ReflectionDraft | undefined>(undefined);
  const writing = useRef(false);
  const discard = useRef(false);

  function remember(value: ReflectionDraft) {
    current.current = value;
    setDraft(value);
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* Server save still runs. */ }
    setState("saving");
  }

  useEffect(() => {
    let active = true;
    session.reflection().then(remote => {
      if (!active) return;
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
      if (active) error instanceof Expired ? expire() : setState("pending");
    });
    return () => { active = false; };
  }, [session, key, reload]);

  useEffect(() => {
    if (!draft || state !== "saving" || writing.current) return;
    const timer = setTimeout(async () => {
      writing.current = true;
      try {
        const saved = await session.reflection(draft);
        if (current.current?.content !== saved.content) {
          remember({ ...saved, content: current.current!.content });
        } else {
          current.current = saved;
          setDraft(saved);
          setState("saved");
          try { sessionStorage.removeItem(key); } catch {}
        }
      } catch (error) {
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
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [state, draft]);

  return <div className="reflection">
    <label>{t("reflection")}
      <textarea dir="auto" rows={6} maxLength={20000} disabled={!draft}
        readOnly={state === "draftConflict" || state === "sync"}
        value={draft?.content ?? ""}
        onChange={event => draft && remember({ ...draft, content: event.target.value })} />
    </label>
    <small role="status">{t(state)}</small>
    {(state === "pending" || state === "draftConflict") &&
      <button onClick={retry}>{t(state === "pending" ? "refresh" : "latest")}</button>}
  </div>;
}
