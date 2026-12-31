import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { LineIcon } from "./LineIcon.js";
import "./preview-cards.css";

export function PreviewCards({ locale }: { locale: Locale }) {
  return <section className="preview-cards" aria-labelledby="preview-title">
    <h2 id="preview-title">{copy(locale, "sample")}</h2>
    {(["overview", "planner", "goals", "reflections", "sadaqah"] as const).map(section =>
      <button key={section} type="button" onClick={() => {
        window.location.hash = section;
        document.getElementById(section)?.focus();
      }}>
        <LineIcon name={section} size={24} />
        <strong>{copy(locale, section)}</strong>
        <span>{copy(locale, `${section}Hint`)}</span>
      </button>
    )}
  </section>;
}
