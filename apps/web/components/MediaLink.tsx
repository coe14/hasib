import type { Locale } from "@hasib/shared";
import { mediaDestination } from "../lib/media.js";
import { copy } from "../lib/copy.js";

export function MediaLink({ locale }: { locale: Locale }) {
  const href = mediaDestination(location.origin, import.meta.env.VITE_SOLAR_MEDIA_URL);
  if (!href) return null;
  return <a className="media-link" href={href} target="_blank" rel="noopener noreferrer"
    aria-label={copy(locale, "openMedia")}>{copy(locale, "navSolar")}</a>;
}
