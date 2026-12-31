import { Brand } from "./Brand.js";
import { Contact } from "./Contact.js";
import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { Privacy } from "./Privacy.js";
import "./footer.css";

export function Footer({ locale, children, leavePreview }: { locale: Locale; leavePreview?: () => void; children?: React.ReactNode }) {
  return <footer className="editorial">
    <div className="wrap">
      <div className="contact">
        <div className="footer-brand">
          <Brand locale={locale} placement="footer" />
          <div>
            <h2><bdi dir="ltr">HASIB</bdi></h2>
            <p className="credit">{copy(locale, "developer")} · {copy(locale, "contribute")}</p>
          </div>
        </div>
        <Contact locale={locale} />
      </div>
      <div className="row footer-tools">
        <nav className="row" aria-label={copy(locale, "footerNav")}>
          <a href="#home" onClick={leavePreview}>{copy(locale, "home")}</a>
          <a href="#dashboard">{copy(locale, "navDashboard")}</a>
          <a href="#reminders">{copy(locale, "navReminders")}</a>
          <a href="#about">{copy(locale, "about")}</a>
        </nav>
        <Privacy locale={locale} />
        {children}
      </div>
      <div className="row colophon">
        <span dir="ltr">© 2026 HASIB</span>
        <span>{copy(locale, "tagline")}</span>
      </div>
    </div>
  </footer>;
}
