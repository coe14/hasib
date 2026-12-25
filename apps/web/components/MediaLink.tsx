import type { Locale } from "@hasib/shared";
import { mediaDestination } from "../lib/media.js";
import { copy } from "../lib/copy.js";

export function MediaLink({ locale }: { locale: Locale }) {
  const href = mediaDestination(location.origin, import.meta.env.VITE_SOLAR_MEDIA_URL);
  if (!href) return null;
  return <aside className="media-link">
    <a href={href} target="_blank" rel="noopener noreferrer">{copy(locale, "openMedia")}</a>
    <p>{copy(locale, "mediaNote")}</p>
  </aside>;
}
