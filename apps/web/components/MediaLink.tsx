import "./library.css";
import type { Locale } from "@hasib/shared";
import { mediaDestination } from "../lib/media.js";
import { copy } from "../lib/copy.js";

export function MediaLink({ locale, card = false }: { locale: Locale; card?: boolean }) {
  const href = mediaDestination(location.origin, import.meta.env.VITE_SOLAR_MEDIA_URL);
  if (!href) return null;
  return <a className={card ? "media-link media-card" : "media-link"} href={href} target="_blank" rel="noopener noreferrer"
    aria-label={copy(locale, "openMedia")}>
    {card ? <>
      <strong>{copy(locale, "navSolar")}</strong>
      <span>{copy(locale, "mediaNote")}</span>
      <u>{copy(locale, "openMedia")}</u>
    </> : copy(locale, "navSolar")}
  </a>;
}
