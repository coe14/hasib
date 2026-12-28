import { flushSync } from "react-dom";
import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { LineIcon } from "./LineIcon.js";
import "./home-cards.css";

export function HomeCards({ locale, preview }: { locale: Locale; preview: () => void }) {
  return <section className="home-cards" id="dashboard" tabIndex={-1} aria-labelledby="preview-title">
    <h2 id="preview-title">{copy(locale, "sample")}</h2>
    {(["overview", "planner", "goals", "reflections", "sadaqah"] as const).map(section =>
      <button key={section} type="button" onClick={() => {
        // Mount the sample before navigating to its fragment.
        flushSync(preview);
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
