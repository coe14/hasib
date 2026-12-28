import { Brand } from "./Brand.js";
import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { LineIcon } from "./LineIcon.js";
import "./starter.css";

export function Starter({ locale, preview }: { locale: Locale; preview: () => void }) {
  return <section id="dashboard" tabIndex={-1} className="starter" aria-labelledby="welcome">
    <div className="welcome-copy">
      <Brand locale={locale} placement="landing" />
      <h1 id="welcome">{copy(locale, "hero")}</h1>
      <p>{copy(locale, "lead")}</p>
      <div className="actions">
        <a href="#signin" onClick={event => {
          event.preventDefault();
          window.location.hash = "signin";
          const input = document.querySelector<HTMLInputElement>('[name=email]');
          input?.focus();
          input?.scrollIntoView({ block: "center" });
        }}>
          {copy(locale, "login")} <LineIcon name="enter" size={20} />
        </a>
        <button className="preview" type="button" onClick={() => { window.location.hash = "dashboard"; preview(); }}>
          <LineIcon name="preview" size={20} /> {copy(locale, "sample")}
        </button>
      </div>
    </div>
    <aside className="thought intention-note">
      <LineIcon name="sunrise" size={35} />
      <strong>{copy(locale, "intention")}</strong>
      <p>{copy(locale, "intentionText")}</p>
    </aside>
    <aside className="thought focus-note">
      <LineIcon name="focus" size={35} />
      <strong>{copy(locale, "focus")}</strong>
      <p>{copy(locale, "focusHint")}</p>
    </aside>
  </section>;
}
