import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { schedule, type Reminder } from "../lib/reminder.js";
import { Button } from "./ui.js";

export function ReminderNotice({ locale, value, due, save }: {
  locale: Locale; value: Reminder; due: boolean; save: (value: Reminder | null) => void;
}) {
  return <div className="row">
    <p role="status" aria-live="polite">
      {copy(locale, value.topic)} · {due ? copy(locale, value.topic === "focus" ? "focusHint" : "intentionText") :
        <>{copy(locale, "due")} <time dateTime={new Date(value.due).toISOString()}>
          {new Intl.DateTimeFormat(locale, { timeStyle: "short" }).format(value.due)}
        </time></>}
    </p>
    <div className="row">
      {due && <Button onClick={() => save(schedule(value.topic, 5))}>{copy(locale, "snooze")}</Button>}
      <Button className="link" onClick={() => save(null)}>{copy(locale, due ? "dismiss" : "cancel")}</Button>
    </div>
  </div>;
}
