import { locales, type Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { About } from "./About.js";
import { Privacy } from "./Privacy.js";
import { MediaLink } from "./MediaLink.js";
import "./footer.css";

export function Footer({ locale, change, children }: {
  locale: Locale; change: (locale: Locale) => void; children?: React.ReactNode;
}) {
  return <footer className="wrap editorial">
    <nav className="row">
      <div className="row">
        <a href="#about">{copy(locale, "about")}</a>
        <a href="#privacy">{copy(locale, "privacy")}</a>
        {children}
      </div>
      <div role="group" aria-label={copy(locale, "language")} dir="ltr">
        {locales.map(code => <button key={code} lang={code} aria-pressed={locale === code}
          onClick={() => change(code)}>{code.toUpperCase()}</button>)}
      </div>
    </nav>
    <div className="notes">
      <About locale={locale} />
      <Privacy locale={locale} />
      <MediaLink locale={locale} />
    </div>
    <div className="row">
      <span dir="ltr">© {new Date().getFullYear()} HASIB</span>
      <span>{copy(locale, "tagline")}</span>
    </div>
  </footer>;
}
