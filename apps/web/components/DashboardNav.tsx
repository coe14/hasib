import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { MediaLink } from "./MediaLink.js";

export function DashboardNav({ locale }: { locale: Locale }) {
  return <nav className="primary dashboard-nav" aria-label={copy(locale, "primaryNav")}>
    {(["overview", "planner", "goals", "reflections", "sadaqah"] as const).map(section =>
      <a key={section} href={"#" + section}>{copy(locale, section)}</a>)}
    <MediaLink locale={locale} />
  </nav>;
}
