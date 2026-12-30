import { useEffect, useState, type ReactNode } from "react";
import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";

const slides = [
  ["quoteAccount", "sourceAccount"],
  ["quoteTomorrow", "sourceTomorrow"],
  ["quotePurify", "sourcePurify"],
  ["quoteDeeds", "sourceDeeds"],
  ["quoteWise", "sourceWise"]
] as const;

export function QuoteCarousel({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [index, select] = useState(0);
  const [paused, pause] = useState(false);
  const [hovered, hover] = useState(false);
  const [focused, focus] = useState(false);
  const [reduced, reduce] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const running = !reduced && !paused && !hovered && !focused;

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => reduce(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => select(current => (current + 1) % slides.length), 5000);
    return () => window.clearInterval(timer);
  }, [running, locale]);

  return <div className="welcome-copy"
    onPointerEnter={event => hover(event.pointerType === "mouse")}
    onPointerLeave={() => hover(false)}
    onFocus={() => focus(true)}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) focus(false); }}>
    <h1 id="welcome" aria-live={running ? "off" : "polite"} aria-atomic="true">
      {slides.map(([quote], i) =>
        <span key={quote} aria-hidden={i !== index}>{copy(locale, quote)}</span>)}
    </h1>
    <div className="quote-tools">
      <p className="quote-source">
        {slides.map(([, source], i) =>
          <span key={source} aria-hidden={i !== index}>{copy(locale, source)}</span>)}
      </p>
      <div className="quote-controls">
        {slides.map(([quote], i) =>
          <button key={quote} type="button" aria-controls="welcome"
            aria-label={copy(locale, "quoteLabel") + " " + (i + 1)}
            aria-current={i === index ? "true" : undefined}
            onClick={() => { select(i); pause(true); }} />)}
        {!reduced && <button type="button" className="quote-toggle" onClick={() => pause(!paused)}>
          {copy(locale, paused ? "resumeQuotes" : "pauseQuotes")}
        </button>}
      </div>
    </div>
    {children}
  </div>;
}
