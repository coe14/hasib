import { useRef, useState, type FormEvent } from "react";
import { registerSchema, type Locale } from "@hasib/shared";
import { Conflict, WebSession } from "../lib/session.js";
import { copy, type WebKey } from "../lib/copy.js";
import { passwordProblem } from "../lib/password.js";
import { Button } from "./ui.js";
import "./register.css";

export function Register({ locale, signedIn, disabled }: {
  locale: Locale; signedIn: (session: WebSession) => void; disabled: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<WebKey>();
  const t = (key: WebKey) => copy(locale, key);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password"));
    const issue = passwordProblem(password, String(data.get("confirm")));
    if (issue) return setProblem(issue);
    const parsed = registerSchema.safeParse({
      name: String(data.get("name")).trim(), email: String(data.get("email")).trim(), password
    });
    if (!parsed.success) return setProblem("invalid");
    setBusy(true);
    setProblem(undefined);
    try {
      const session = await WebSession.register(parsed.data);
      dialog.current?.close();
      signedIn(session);
      window.scrollTo(0, 0);
    } catch (error) {
      setProblem(error instanceof Conflict ? "accountConflict" : "failed");
    } finally { setBusy(false); }
  }

  return <>
    <Button className="link register" aria-haspopup="dialog" disabled={disabled} onClick={() => { setOpen(true); dialog.current?.showModal(); }}>
      {t("register")}
    </Button>
    <dialog className="registration" ref={dialog} aria-labelledby="registration-title"
      onCancel={event => { if (busy) event.preventDefault(); }}
      onClose={() => { setOpen(false); setProblem(undefined); }}>
      <h2 id="registration-title">{t("register")}</h2>
      {open && <form method="post" onSubmit={create}>
        <fieldset disabled={busy}>
          <label>{t("name")}<input name="name" dir="auto" autoComplete="name" required minLength={2} maxLength={80} /></label>
          <label>{t("email")}<input name="email" type="email" dir="ltr" autoComplete="email" required /></label>
          <label>{t("password")}<input name="password" type="password" autoComplete="new-password" required aria-describedby="limit" /></label>
          <small id="limit">{t("passwordHint")}</small>
          <label>{t("confirm")}<input name="confirm" type="password" autoComplete="new-password" required /></label>
          {problem && <p role="alert">{t(problem)}</p>}
          <div className="row">
            <Button type="submit">{t(busy ? "saving" : "register")}</Button>
            <Button className="link" onClick={() => dialog.current?.close()}>{t("cancel")}</Button>
          </div>
        </fieldset>
      </form>}
    </dialog>
  </>;
}
