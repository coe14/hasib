import "./process.css";
import type { Locale } from "@hasib/shared";
import { processCopy } from "../lib/processCopy.js";

export function ProcessPath({ locale }: { locale: Locale }) {
  const text = processCopy[locale] ?? processCopy.en;
  return <section className="process" aria-labelledby="process-heading">
    <span>{text.label}</span>
    <h2 id="process-heading">{text.heading}</h2>
    <p>{text.lead}</p>
    <ol>
      {text.steps.map(([title, detail], index) =>
        <li key={index}>
          <details>
            <summary>
              <bdi dir="ltr" aria-hidden="true">0{index + 1}</bdi>
              {title}
            </summary>
            <p>{detail}</p>
          </details>
        </li>
      )}
    </ol>
  </section>;
}
