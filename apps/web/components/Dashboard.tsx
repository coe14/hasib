import "./board.css";
import type { DashboardDto, Locale } from "@hasib/shared";
import type { WebSession } from "../lib/session.js";
import { copy } from "../lib/copy.js";
import { useTaskChange } from "./useTaskChange.js";
import { DashboardNav } from "./DashboardNav.js";
import { PreviewCards } from "./PreviewCards.js";
import { Overview } from "./Overview.js";
import { Planner } from "./planner/Planner.js";
import { Reminders } from "./Reminders.js";
import { Goals } from "./Goals.js";
import { Habits } from "./Habits.js";
import { Journal } from "./Journal.js";
import { Log } from "./giving/Log.js";
import { GivingPreview } from "./GivingPreview.js";
import { MediaLink } from "./MediaLink.js";
import { Eyebrow } from "./ui.js";

export function Dashboard({ locale, data, session, reload, expire }: {
  locale: Locale; data: DashboardDto; session: WebSession | null;
  reload: () => Promise<unknown>; expire: () => void;
}) {
  const actions = useTaskChange(session, reload, expire);
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(new Date());
  const owner = data.userId ?? "sample";
  return <div className="dashboard" id="dashboard" tabIndex={-1}>
    <div className="intro">
      <Eyebrow>{copy(locale, "navDashboard")} · {date}</Eyebrow>
      <h1>{copy(locale, "greeting")}</h1>
      <p>{copy(locale, "noJudgment")}</p>
    </div>
    <DashboardNav locale={locale} />
    {!session && <PreviewCards locale={locale} />}
    <Overview locale={locale} data={data} actions={actions} />
    <Planner session={session} expire={expire} owner={owner} locale={locale} />
    <Reminders owner={owner} locale={locale} />
    <div className="grid stewardship">
      <Goals locale={locale} data={data} session={session} actions={actions} reload={reload} expire={expire} />
      <div className="journal-column">
        <Habits habits={data.habits} locale={locale} />
        <Journal locale={locale} userId={data.userId} session={session} expire={expire} />
      </div>
    </div>
    <div id="sadaqah" role="region" aria-label={copy(locale, "sadaqah")} tabIndex={-1}>
      {session && data.userId
        ? <Log owner={owner} session={session} locale={locale} refresh={() => reload().catch(() => undefined)} expire={expire} />
        : <GivingPreview locale={locale} />}
    </div>
    <MediaLink locale={locale} card />
  </div>;
}
