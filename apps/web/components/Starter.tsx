import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import "./starter.css";

export function Starter({ locale, preview }: { locale: Locale; preview: () => void }) {
  return <section className="starter" aria-labelledby="welcome">
    <div>
      <h1 id="welcome">{copy(locale, "hero")}</h1>
      <p>{copy(locale, "lead")}</p>
      <div className="actions">
        <a href="#signin" onClick={event => {
          event.preventDefault();
          const input = document.querySelector<HTMLInputElement>('[name=email]');
          input?.focus();
          input?.scrollIntoView({ block: "center" });
        }}>
          {copy(locale, "login")}
        </a>
        <button className="preview" type="button" onClick={preview}>{copy(locale, "sample")}</button>
      </div>
    </div>
    <svg viewBox="0 0 360 310" aria-hidden="true">
      <defs>
        <clipPath id="arch"><path d="M20 300V165a160 160 0 0 1 320 0v135Z"/></clipPath>
        <linearGradient id="sky" x2="0" y2="1"><stop stopColor="#fbebc3"/><stop offset="1" stopColor="#fffaf0"/></linearGradient>
      </defs>
      <g clipPath="url(#arch)">
        <path fill="url(#sky)" d="M0 0h360v310H0z"/>
        <circle cx="183" cy="132" r="42" fill="#d59d45"/>
        {[55,70,85,100].map(r => <circle key={r} cx="183" cy="132" r={r} stroke="#ceaa64" opacity=".5" fill="none"/>)}
        <path d="M0 140Q170 225 360 130V310H0" fill="#97af96"/>
        <path d="M0 245Q180 132 360 220V310H0" fill="#456c5a"/>
        <path d="M0 203Q210 298 360 206V310H0" fill="#173f34"/>
        <path d="M197 183Q110 208 196 228T132 304H212Q290 248 205 226T197 183" fill="#f5e2ae"/>
      </g>
    </svg>
  </section>;
}
