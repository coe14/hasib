import { Brand } from "./Brand.js";
import { Contact } from "./Contact.js";
import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { Privacy } from "./Privacy.js";
import "./footer.css";

export function Footer({ locale, children, leavePreview }: { locale: Locale; leavePreview?: () => void; children?: React.ReactNode }) {
  return <footer className="editorial">
    <div className="wrap">
      <Brand locale={locale} placement="footer" />
      <Contact locale={locale} />
      <div className="row footer-tools">
        <div className="row">
          <a href="#home" onClick={leavePreview}>{copy(locale, "home")}</a>
          <a href="#about">{copy(locale, "about")}</a>
        </div>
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
