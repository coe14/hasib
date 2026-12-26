import { useEffect, useState } from "react";
import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { parseReminder, phase, type Reminder } from "../lib/reminder.js";
import { readReminder, writeReminder } from "../lib/reminderStore.js";
import { ReminderForm } from "./ReminderForm.js";
import { ReminderNotice } from "./ReminderNotice.js";
import "./reminders.css";

export function Reminders({ locale, owner }: { locale: Locale; owner: string }) {
  const [value, setValue] = useState(() => parseReminder(readReminder(owner)));
  const [now, setNow] = useState(Date.now);
  const state = phase(value, now);

  useEffect(() => {
    if (!value || state !== "waiting") return;
    const update = () => setNow(Date.now());
    const timer = setTimeout(update, Math.max(0, Math.min(3600000, value.due - Date.now())));
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [value, state, now]);

  function save(next: Reminder | null) {
    writeReminder(owner, next);
    setNow(Date.now());
    setValue(next);
  }

  return <section className="reminders" id="reminders" tabIndex={-1} aria-label={copy(locale, "reminder")}>
    {value ? <ReminderNotice locale={locale} value={value} due={state === "due"} save={save} /> :
      <details>
        <summary>{copy(locale, "reminder")}</summary>
        <p>{copy(locale, "reminderHint")}</p>
        <ReminderForm locale={locale} save={save} />
      </details>}
  </section>;
}
