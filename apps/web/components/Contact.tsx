import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";

const profiles = [
  ["github", "https://github.com/coe14"],
  ["linkedin", "https://www.linkedin.com/in/rehima-yesuf"],
  ["telegram", "https://t.me/Dvp_272022"]
] as const;
const email = "rehimayesuf49@gmail.com";

export function Contact({ locale }: { locale: Locale }) {
  return <address>
    <a href={"mailto:" + email}>{copy(locale, "gmail")} · <bdi dir="ltr">{email}</bdi></a>
    {profiles.map(([key, href]) => <a key={key} href={href} target="_blank"
      rel="noopener noreferrer">{copy(locale, key)}</a>)}
  </address>;
}
