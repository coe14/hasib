import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { LineIcon } from "./LineIcon.js";
import "./growth-path.css";

const steps = [
  { title: "faithTitle", body: "faithBody", target: "about", icon: "sunrise" },
  { title: "purposeTitle", body: "purposeBody", target: "planner", icon: "goals" },
  { title: "growthTitle", body: "growthBody", target: "reflections", icon: "reflections" }
] as const;

export function GrowthPath({ locale }: { locale: Locale }) {
  const t = (key: Parameters<typeof copy>[1]) => copy(locale, key);
  return <section className="growth-path" aria-labelledby="path-heading">
    <h2 id="path-heading">{t("pathTitle")}</h2>
    <p>{t("pathLead")}</p>
    <ol>
      {steps.map(({ title, body, target, icon }, index) =>
        <li key={target}>
          <a href={"#" + target}>
            <span className="path-number"><bdi dir="ltr">0{index + 1}</bdi><LineIcon name={icon} size={25} /></span>
            <h3>{t(title)}</h3>
            <p>{t(body)}</p>
            <span className="path-link">
              {target !== "about" && t("sample") + " / "}{t(target)}
              <LineIcon name="enter" size={18} />
            </span>
          </a>
        </li>
      )}
    </ol>
  </section>;
}
