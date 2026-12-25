export const delays = [5, 15, 30, 60] as const;
export type Delay = typeof delays[number];
export type Topic = "intention" | "focus";
export type Reminder = { topic: Topic; due: number };

export function schedule(topic: Topic, minutes: Delay, now = Date.now()): Reminder {
  return { topic, due: now + minutes * 60000 };
}

export function phase(reminder: Reminder | null, now: number) {
  if (!reminder) return "off";
  return now < reminder.due ? "waiting" : "due";
}

export function parseReminder(raw: string | null): Reminder | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if ((value?.topic === "intention" || value?.topic === "focus") &&
        Number.isSafeInteger(value.due) && value.due > 0 && value.due <= 8640000000000000)
      return { topic: value.topic, due: value.due };
  } catch { /* A damaged preference should never interrupt the dashboard. */ }
  return null;
}
