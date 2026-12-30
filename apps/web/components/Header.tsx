import { useSyncExternalStore } from "react";
import { Brand } from "./Brand.js";
import "./shell.css";
import { locales, type Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { LineIcon } from "./LineIcon.js";

function subscribeToLocation(update: () => void) {
  window.addEventListener("hashchange", update);
  return () => window.removeEventListener("hashchange", update);
}

function primarySection() {
  const { hash } = window.location;
  if (hash === "#about" || hash === "#reminders" || hash === "#home") return hash;
  if (hash === "#privacy") return "#about";
  return hash === "#signin" || !hash ? undefined : "#dashboard";
}

export function Header({ locale, setLocale, mode, children, leavePreview }: {
  leavePreview?: () => void;
  mode?: "signed" | "preview"; locale: Locale; setLocale: (value: Locale) => void; children?: React.ReactNode;
}) {
  const active = useSyncExternalStore(subscribeToLocation, primarySection) ?? (mode ? "#dashboard" : "#home");
  return (
    <header id="home" tabIndex={-1} className="masthead">
      <div className="wrap row">
        <Brand locale={locale} placement="header" />
        <nav className="primary" aria-label={copy(locale, "primaryNav")}>
          <a href="#home" onClick={leavePreview} aria-current={active === "#home" ? "location" : undefined}>{copy(locale, "home")}</a>
          <a href="#dashboard" aria-current={active === "#dashboard" ? "location" : undefined}>{copy(locale, "navDashboard")}</a>
          <a href="#reminders" aria-current={active === "#reminders" ? "location" : undefined}>{copy(locale, "navReminders")}</a>
          <a href="#about" aria-current={active === "#about" ? "location" : undefined}>{copy(locale, "navAbout")}</a>
        </nav>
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
