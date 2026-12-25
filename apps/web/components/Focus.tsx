import { useEffect, useState } from "react";
import { translate, type Locale } from "@hasib/shared";
import { Button, Card, Eyebrow } from "./ui.js";

const duration = 25 * 60;
type Clock = { remaining: number; deadline: number | null };
const initial: Clock = { remaining: duration, deadline: null };

function restore(key: string): Clock {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (Number.isInteger(value?.remaining) && value.remaining >= 0 && value.remaining <= duration &&
        (value.deadline === null || Number.isSafeInteger(value.deadline))) return value;
  } catch { /* Keep the countdown available if browser storage is blocked. */ }
  return initial;
}

export function Focus({ owner, locale, minutes }: { owner: string; locale: Locale; minutes: number }) {
  const key = "hasib.focus." + owner;
  const t = (name: string) => translate(locale, name);
  const [clock, setClock] = useState(() => restore(key));
  const [now, setNow] = useState(Date.now);
  const remaining = clock.deadline === null ? clock.remaining :
    Math.max(0, Math.min(duration, Math.ceil((clock.deadline - now) / 1000)));
  const running = !!clock.deadline && remaining > 0;

  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    const interval = setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [running]);

  function update(next: Clock) {
    setNow(Date.now());
    setClock(next);
    try {
      if (next === initial) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(next));
    } catch { /* Continue in memory. */ }
  }

  function toggle() {
    const seconds = remaining || duration;
    update({ remaining: seconds, deadline: running ? null : Date.now() + seconds * 1000 });
  }

  return <Card className="focus">
    <div className="row">
      <Eyebrow>{t("focus")}</Eyebrow>
      <span className="timer" dir="ltr" role="timer">
        {String(Math.floor(remaining / 60)).padStart(2, "0")}:{String(remaining % 60).padStart(2, "0")}
      </span>
    </div>
    <p><strong className="number">{minutes}</strong> {t("minutes")}</p>
    <p className="hint" role="status">{t(remaining ? "localTimer" : "breakTime")}</p>
    <div className="row">
      <Button onClick={toggle}>{t(running ? "pause" : remaining > 0 && remaining < duration ? "resume" : "start")}</Button>
      <Button onClick={() => update(initial)}>{t("reset")}</Button>
    </div>
  </Card>;
}
