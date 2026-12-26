import type { DashboardDto } from "@hasib/shared";

export type Task = NonNullable<DashboardDto["tasks"]>[number];
export type Filter = "allTasks" | "remaining" | "finished";

export function canComplete(task: Task) {
  return task.status === "TODO" || task.status === "IN_PROGRESS";
}

export function taskMatches(task: Task, filter: Filter) {
  return filter === "allTasks" || (filter === "finished" ? task.status === "DONE" : canComplete(task));
}

export function pendingTask(task: Task, pendingId?: string): Task {
  if (task.id !== pendingId || (!task.canUndo && !canComplete(task))) return task;
  return { ...task, status: task.canUndo ? "TODO" : "DONE", canUndo: false };
}
