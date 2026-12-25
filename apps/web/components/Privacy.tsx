import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";

export function Privacy({ locale }: { locale: Locale }) {
  return <section id="privacy" tabIndex={-1}>
    <h2>{copy(locale, "privacy")}</h2>
    <p>{copy(locale, "ownership")}</p>
    <p>{copy(locale, "storageNote")}</p>
    <p>{copy(locale, "reviewNote")}</p>
  </section>;
}
