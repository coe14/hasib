import { locales, type Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { LineIcon } from "./LineIcon.js";
import { MediaLink } from "./MediaLink.js";

export function Header({ locale, setLocale, children }: {
  locale: Locale; setLocale: (value: Locale) => void; children?: React.ReactNode;
}) {
  return (
    <header className="masthead">
      <div className="wrap row">
        <div className="brand">
          <LineIcon name="arch" size={36} />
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
