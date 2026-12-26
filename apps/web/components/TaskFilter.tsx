import type { Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import type { Filter } from "../lib/taskState.js";
import { Button } from "./ui.js";

export function TaskFilter({ locale, filter, select }: {
  locale: Locale; filter: Filter; select: (filter: Filter) => void;
}) {
  return <div role="group" className="task-filter" aria-label={copy(locale, "tasks")}>
    {(["allTasks", "remaining", "finished"] as const).map(value =>
      <Button key={value} aria-pressed={filter === value} onClick={() => select(value)}>
        {copy(locale, value)}
      </Button>)}
  </div>;
}
