import { useState } from "react";
import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { delays, schedule, type Delay, type Reminder, type Topic } from "../lib/reminder.js";

export function ReminderForm({ locale, save }: { locale: Locale; save: (value: Reminder) => void }) {
  const [topic, setTopic] = useState<Topic>("intention");
  const [delay, setDelay] = useState<Delay>(15);
  return <form onSubmit={event => { event.preventDefault(); save(schedule(topic, delay)); }}>
    <label>{copy(locale, "topic")}
      <select name="topic" value={topic} onChange={e => setTopic(e.target.value as Topic)}>
        <option value="intention">{copy(locale, "intention")}</option>
        <option value="focus">{copy(locale, "focus")}</option>
      </select>
    </label>
    <label>{copy(locale, "delay")}
      <select name="delay" value={delay} onChange={e => setDelay(Number(e.target.value) as Delay)}>
        {delays.map(n => <option key={n} value={n}>{n.toLocaleString(locale)} {copy(locale, "minutes")}</option>)}
      </select>
    </label>
    <button type="submit">{copy(locale, "schedule")}</button>
  </form>;
}
