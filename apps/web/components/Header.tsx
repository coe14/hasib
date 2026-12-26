import "./shell.css";
import { DashboardNav } from "./DashboardNav.js";
import { locales, type Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { LineIcon } from "./LineIcon.js";

export function Header({ locale, setLocale, mode, children }: {
  mode?: "signed" | "preview"; locale: Locale; setLocale: (value: Locale) => void; children?: React.ReactNode;
}) {
  return (
    <header id="home" tabIndex={-1} className="masthead">
      <div className="wrap row">
        <div className="brand">
          <LineIcon name="arch" size={38} />
          HASIB
        </div>
        {mode ? <DashboardNav locale={locale} /> : <nav className="primary" aria-label={copy(locale, "primaryNav")}>
          <a href="#about">{copy(locale, "navAbout")}</a>
          <a href="#reminders">{copy(locale, "navReminders")}</a>
          <a href="#progress">{copy(locale, "progress")}</a>
        </nav>}
        <div className="row account-controls">
          {mode && <span className="session-state">{copy(locale, mode)}</span>}
          <label className="language">
            <LineIcon name="globe" size={18} />
            <select id="locale" aria-label={copy(locale, "language")} value={locale} onChange={event => setLocale(event.target.value as Locale)}>
              {locales.map(item => <option key={item} value={item}>{item.toUpperCase()}</option>)}
            </select>
          </label>
          {children}
        </div>
      </div>
    </header>
  );
}
