import { useState } from "react";
import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import "./brand.css";

type Placement = "header" | "landing" | "footer";

export function Brand({ locale, placement }: { locale: Locale; placement: Placement }) {
  const [failed, setFailed] = useState(false);
  const landing = placement === "landing";
  const label = copy(locale, landing ? "about" : "home");
  return <a className={"brand-link brand-" + placement} href={landing ? "#about" : "#home"}
    data-fallback={failed || undefined}
    aria-label={landing ? label : "HASIB · " + label}>
    {!failed && <img src="/brand/hasib-logo-ar.png" alt={copy(locale, "brandAlt")}
      width={160} height={160} onError={() => setFailed(true)} />}
    {failed && <bdi dir="ltr">HASIB</bdi>}
  </a>;
}
