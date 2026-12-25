import type { Reminder } from "./reminder";

const key = (owner: string) => "hasib.reminder." + owner;

export function readReminder(owner: string) {
  try { return sessionStorage.getItem(key(owner)); }
  catch { return null; }
}

export function writeReminder(owner: string, value: Reminder | null) {
  try {
    if (value) sessionStorage.setItem(key(owner), JSON.stringify(value));
    else sessionStorage.removeItem(key(owner));
  } catch { /* The reminder remains available in memory. */ }
}
