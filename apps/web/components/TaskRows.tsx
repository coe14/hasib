import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { canComplete, pendingTask, type Task } from "../lib/taskState.js";
import type { TaskChange } from "./useTaskChange.js";
import { Button } from "./ui.js";

export function TaskRows({ tasks, actions, locale, editable }: {
  tasks: Task[]; actions: TaskChange; locale: Locale; editable: boolean;
}) {
  return tasks.map(task => {
    const view = pendingTask(task, actions.pending);
    const pending = actions.pending === task.id;
    return <div key={task.id} className="row habit task-row" aria-busy={pending}>
      <span className={view.status === "DONE" ? "done" : ""}><bdi>{task.title}</bdi></span>
      {pending ? <small role="status">{copy(locale, "pending")}</small>
        : editable && (task.canUndo || canComplete(task))
          ? <Button disabled={!!actions.pending || actions.failed} onClick={() => actions.change(task)}>
              {copy(locale, task.canUndo ? "undo" : "complete")}
            </Button>
          : <small>{copy(locale, task.status === "DONE" || task.status === "EXCUSED" ? task.status : "remaining")}</small>}
    </div>;
  });
}
