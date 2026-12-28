import { Brand } from "./Brand.js";
import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { LineIcon } from "./LineIcon.js";
import "./starter.css";

export function Starter({ locale, preview, signIn }: { locale: Locale; preview: () => void; signIn: () => void }) {
  return <section className="starter" aria-labelledby="welcome">
    <div className="welcome-copy">
      <Brand locale={locale} placement="landing" />
      <h1 id="welcome">{copy(locale, "hero")}</h1>
      <p>{copy(locale, "lead")}</p>
      <div className="actions">
        <button className="login" type="button" aria-haspopup="dialog" onClick={signIn}>
          {copy(locale, "login")} <LineIcon name="enter" size={20} />
        </button>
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
