import type { DashboardDto, Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { Card, Eyebrow, Empty } from "./ui.js";

export function Habits({ locale, habits }: { locale: Locale; habits: DashboardDto["habits"] }) {
  return <Card className="routines">
    <Eyebrow>{copy(locale, "habits")}</Eyebrow>
    <h2>{copy(locale, "routine")}</h2>
    {!habits.length && <Empty locale={locale} />}
    {habits.map(({ name, completedToday }, index) => <div className="row habit" key={index}>
      <span className={completedToday ? "done" : ""}><bdi>{name}</bdi></span>
      <small>{copy(locale, completedToday ? "habitDone" : "habitOpen")}</small>
    </div>)}
  </Card>;
}
