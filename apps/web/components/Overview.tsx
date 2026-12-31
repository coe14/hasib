import "./overview.css";
import type { DashboardDto, Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import type { TaskChange } from "./useTaskChange.js";
import { Card, Eyebrow, Progress, Button } from "./ui.js";
import { Focus } from "./Focus.js";
import { PrivacyNote } from "./PrivacyNote.js";

export function Overview({ locale, data, actions }: {
  locale: Locale; data: DashboardDto; actions: TaskChange;
}) {
  const { completedTasks, totalTasks, percentage } = data.progress;
  const undo = data.tasks?.find(item => item.id === actions.last && item.canUndo)
    ?? data.tasks?.find(item => item.canUndo);
  return <div className="overview" id="overview" role="region" aria-label={copy(locale, "overview")} tabIndex={-1}>
    <Card className="intention">
      <Eyebrow>{copy(locale, "intention")}</Eyebrow>
      <h2>{copy(locale, "intentionText")}</h2>
      <div className="progress-summary" id="progress" tabIndex={-1}>
        <div>
          <Eyebrow>{!data.userId && copy(locale, "preview") + " / "}{copy(locale, "progress")}</Eyebrow>
          <strong className="number">{percentage}%</strong>
        </div>
        <div className="completion">
          <div className="row completion-labels">
            <span><bdi dir="ltr">{completedTasks} / {totalTasks}</bdi> {copy(locale, "openTasks")}</span>
            <span>{copy(locale, "streakSafe")}</span>
          </div>
          <Progress value={percentage} />
        </div>
      </div>
      {undo && <Button className="link quick-undo" disabled={!!actions.pending || actions.failed}
        onClick={() => actions.change(undo)}>{copy(locale, "undo")} · <bdi>{undo.title}</bdi></Button>}
      <a href="#goals">{copy(locale, "tasks")}</a>
    </Card>
    <Focus owner={data.userId ?? "preview"} locale={locale} minutes={data.focusMinutes} />
    <PrivacyNote locale={locale} />
  </div>;
}
