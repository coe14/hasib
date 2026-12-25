import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";

export function About({ locale }: { locale: Locale }) {
  return <section id="about" tabIndex={-1}>
    <h2>{copy(locale, "about")}</h2>
    <p>{copy(locale, "steward")}</p>
    <p>{copy(locale, "principles")}</p>
    <p>{copy(locale, "voluntary")}</p>
  </section>;
}
