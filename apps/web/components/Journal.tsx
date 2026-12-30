import type { Locale } from "@hasib/shared";
import type { WebSession } from "../lib/session.js";
import { copy } from "../lib/copy.js";
import { Card, Eyebrow } from "./ui.js";
import { Reflection } from "./Reflection.js";

export function Journal({ locale, session, userId, expire }: {
  locale: Locale; session: WebSession | null; userId?: string; expire: () => void;
}) {
  return <Card id="reflections" aria-label={copy(locale, "reflections")} tabIndex={-1}>
    <Eyebrow>{copy(locale, "reflections")}</Eyebrow>
    <h2>{copy(locale, "prompt")}</h2>
    {session && userId
      ? <Reflection userId={userId} session={session} locale={locale} expire={expire} />
      : <p className="hint">{copy(locale, "noReflection")}</p>}
  </Card>;
}
