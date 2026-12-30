import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";

export function PrivacyNote({ locale }: { locale: Locale }) {
  return <aside className="privacy-note">
    <p>{copy(locale, "privacyBrief")}</p>
    <a href="#privacy" onClick={() => {
      const privacy = document.querySelector<HTMLDetailsElement>("#privacy");
      if (privacy) privacy.open = true;
    }}>{copy(locale, "privacy")}</a>
  </aside>;
}
