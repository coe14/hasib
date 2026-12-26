import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";

export function Privacy({ locale }: { locale: Locale }) {
  return <details id="privacy">
    <summary>{copy(locale, "privacy")}</summary>
    <p>{copy(locale, "ownership")}</p>
    <p>{copy(locale, "storageNote")}</p>
    <p>{copy(locale, "reviewNote")}</p>
  </details>;
}
