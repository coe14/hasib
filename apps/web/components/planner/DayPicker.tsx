import type { Locale } from "@hasib/shared";
import { localDay, stepDay } from "../../lib/day.js";
import { copy } from "../../lib/copy.js";
import { Button } from "../ui.js";

export function DayPicker({ locale, day, change }: {
  locale: Locale; day: string; change: (day: string) => void;
}) {
  return <div className="row day-picker">
    <Button aria-label={copy(locale, "previous")} disabled={day <= "0001-01-01"}
      onClick={() => change(stepDay(day, -1))}><span aria-hidden="true">‹</span></Button>
    <input type="date" value={day} min="0001-01-01" max="9999-12-31"
      aria-label={copy(locale, "daySelect")} onChange={event => {
        if (event.target.value && event.target.validity.valid) change(event.target.value);
      }} />
    <Button aria-label={copy(locale, "next")} disabled={day >= "9999-12-31"}
      onClick={() => change(stepDay(day, 1))}><span aria-hidden="true">›</span></Button>
    <Button className="link" onClick={() => change(localDay())}>{copy(locale, "todayPlan")}</Button>
  </div>;
}
