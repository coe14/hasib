import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { ContactLinks } from "./Contact.js";

export function About({ locale }: { locale: Locale }) {
  return <section id="about" tabIndex={-1} aria-labelledby="about-title">
    <div className="about-story">
      <div>
        <p className="eyebrow">{copy(locale, "about")}</p>
        <h2 id="about-title">{copy(locale, "steward")}</h2>
        <p>{copy(locale, "grounding")}</p>
        <p>{copy(locale, "dailyWork")}</p>
        <p>{copy(locale, "purpose")}</p>
        <p>{copy(locale, "voluntary")}</p>
      </div>
      <section className="review-card" aria-labelledby="muhasabah-title">
        <p className="eyebrow">{copy(locale, "muhasabah")}</p>
        <h3 id="muhasabah-title">{copy(locale, "selfReview")}</h3>
        <p>{copy(locale, "principles")}</p>
        <p>{copy(locale, "reviewNoteAbout")}</p>
        <p className="review-prompt">{copy(locale, "reviewQuestion")}</p>
      </section>
    </div>
  </section>;
}

export function Maintainer({ locale }: { locale: Locale }) {
  return <section className="maintainer" aria-labelledby="maintainer-title">
    <div>
      <h3 id="maintainer-title">{copy(locale, "maintainer")}</h3>
      <p>{copy(locale, "creator")}</p>
      <p>{copy(locale, "contribute")}</p>
    </div>
    <ContactLinks locale={locale} compact />
  </section>;
}
