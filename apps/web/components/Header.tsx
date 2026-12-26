import { locales, type Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { MediaLink } from "./MediaLink.js";

export function Header({ locale, setLocale, children }: {
  locale: Locale; setLocale: (value: Locale) => void; children?: React.ReactNode;
}) {
  return (
    <header className="masthead">
      <div className="wrap row">
        <div className="brand">
          <svg aria-hidden="true" viewBox="0 0 40 44" width="36" height="40">
            <path d="M4 40V20Q4 11 20 3Q36 11 36 20V40Z" fill="none" stroke="currentColor" strokeWidth="2"/>
            <path d="M12 40V23Q12 18 20 13Q28 18 28 23V40" fill="none" stroke="currentColor" strokeWidth="2"/>
            <circle cx="20" cy="29" r="3" fill="currentColor"/>
          </svg>
          HASIB
        </div>
        <nav className="primary" aria-label={copy(locale, "primaryNav")}>
          <a href="#about">{copy(locale, "navAbout")}</a>
          <a href="#reminders">{copy(locale, "navReminders")}</a>
          <a href="#progress">{copy(locale, "progress")}</a>
          <MediaLink locale={locale} />
        </nav>
        <div className="row account-controls">
          <label className="language">
            <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/>
            </svg>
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
