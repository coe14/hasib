import { useLayoutEffect, useRef } from "react";
import { QuoteCarousel } from "./QuoteCarousel.js";
import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { LineIcon } from "./LineIcon.js";
import "./starter.css";

export function Starter({ locale, preview, signIn, notice }: {
  locale: Locale; preview: () => void; signIn: () => void; notice?: string;
}) {
  const hero = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const section = hero.current;
    const header = document.querySelector(".masthead");
    if (!section || !header) return;

    // The pill wraps at narrow widths and can resize when localized fonts load.
    const measure = () => section.style.setProperty("--header-height", header.getBoundingClientRect().height + "px");
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header, { box: "border-box" });
    return () => observer.disconnect();
  }, []);

  return <section ref={hero} className="starter" aria-labelledby="welcome">
    {notice && <p role="alert">{notice}</p>}
    <QuoteCarousel locale={locale}>
      <div className="actions">
        <button className="login" type="button" aria-haspopup="dialog" onClick={signIn}>
          {copy(locale, "login")} <LineIcon name="enter" size={20} />
        </button>
        <button className="preview" type="button" onClick={() => { window.location.hash = "overview"; preview(); }}>
          <LineIcon name="preview" size={20} /> {copy(locale, "sample")}
        </button>
      </div>
    </QuoteCarousel>
    <aside className="thought intention-note">
      <LineIcon name="sunrise" size={35} />
      <strong>{copy(locale, "intention")}</strong>
      <p>{copy(locale, "intentionText")}</p>
    </aside>
    <aside className="thought focus-note">
      <LineIcon name="focus" size={35} />
      <strong>{copy(locale, "focus")}</strong>
      <p>{copy(locale, "focusHint")}</p>
    </aside>
  </section>;
}
