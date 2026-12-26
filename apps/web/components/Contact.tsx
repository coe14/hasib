import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";

const profiles = [
  ["github", "https://github.com/coe14"],
  ["linkedin", "https://www.linkedin.com/in/rehima-yesuf"],
  ["telegram", "https://t.me/Dvp_272022"]
] as const;
const email = "rehimayesuf49@gmail.com";

export function Contact({ locale }: { locale: Locale }) {
  return <section className="contact" aria-labelledby="coaching">
    <div>
      <h2 id="coaching">{copy(locale, "coaching")}</h2>
      <p>{copy(locale, "invitation")}</p>
      <p className="credit">{copy(locale, "developer")}</p>
    </div>
    <ContactLinks locale={locale} />
  </section>;
}

export function ContactLinks({ locale, compact = false }: { locale: Locale; compact?: boolean }) {
  return <address>
    <a href={"mailto:" + email}>{copy(locale, "gmail")}{!compact && <> · <bdi dir="ltr">{email}</bdi></>}</a>
    <div className="row">
      {profiles.map(([key, href]) => <a key={key} href={href} target="_blank"
        rel="noopener noreferrer">{copy(locale, key)}</a>)}
    </div>
  </address>;
}
