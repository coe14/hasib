import "./goals.css";
import { useState } from "react";
import type { DashboardDto, Locale } from "@hasib/shared";
import type { WebSession } from "../lib/session.js";
import { copy } from "../lib/copy.js";
import { taskMatches, type Filter } from "../lib/taskState.js";
import type { TaskChange } from "./useTaskChange.js";
import { AddItem } from "./AddItem.js";
import { TaskFilter } from "./TaskFilter.js";
import { TaskRows } from "./TaskRows.js";
import { Card, Eyebrow, Progress, RequestError } from "./ui.js";

export function Goals({ data, locale, session, actions, reload, expire }: {
  data: DashboardDto; locale: Locale; session: WebSession | null; actions: TaskChange;
  reload: () => Promise<unknown>; expire: () => void;
}) {
  const [filter, select] = useState<Filter>("allTasks");
  const props = { locale, expire, reload };
  return <Card id="goals" aria-label={copy(locale, "goals")} tabIndex={-1}>
    <div className="row">
      <div>
        <Eyebrow>{copy(locale, "active")} · {data.goals.filter(goal => goal.status === "ACTIVE").length}</Eyebrow>
        <h2>{copy(locale, "goals")}</h2>
      </div>
      {session && <AddItem {...props} session={session} />}
    </div>
    {data.tasks?.length ? <TaskFilter locale={locale} filter={filter} select={select} /> : null}
    {actions.failed && <RequestError error={actions.failure} locale={locale} retry={actions.reconcile} />}
    {!data.goals.length && <p className="empty">{copy(locale, "noGoals")}</p>}
    {data.goals.map(goal => {
      const all = data.tasks?.filter(task => task.goalId === goal.id) ?? [];
      const visible = all.filter(task => taskMatches(task, filter));
      return <section className="goal" key={goal.id}>
        <div className="row"><strong><bdi>{goal.title}</bdi></strong><span>{goal.progress}%</span></div>
        {goal.description && <p dir="auto">{goal.description}</p>}
        <Progress value={goal.progress} />
        <TaskRows tasks={visible} actions={actions} locale={locale} editable={!!session} />
        {!visible.length && <p className="empty">{copy(locale, all.length ? "empty" : "noTasks")}</p>}
        {session && goal.status === "ACTIVE" && <AddItem {...props} session={session} goalId={goal.id}
          reload={async () => { await reload(); select("allTasks"); }} />}
      </section>;
    })}
  </Card>;
}
