import { Contact } from "./Contact.js";
import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { Privacy } from "./Privacy.js";
import "./footer.css";

export function Footer({ locale, children }: { locale: Locale; children?: React.ReactNode }) {
  return <footer className="editorial">
    <div className="wrap">
      <Contact locale={locale} />
      <div className="row footer-tools">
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
