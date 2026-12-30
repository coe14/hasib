import test from "node:test";
import assert from "node:assert/strict";
import { pendingTask, taskMatches } from "../lib/taskState.ts";

const todo = { id: "a", status: "TODO", canUndo: false };
test("pending toggles are reversible projections without local grants", () => {
  const pending = pendingTask(todo, "a");
  assert.deepEqual(pending, { ...todo, status: "DONE" });
  assert.equal(pendingTask(todo, "b"), todo);
  assert.equal(pendingTask(todo), todo);
  assert.deepEqual(pendingTask({ ...pending, canUndo: true }, "a"), todo);
  assert.equal(pendingTask(pending, "a"), pending);
});
test("open task filter excludes excused and finished tasks", () => {
  for (const status of ["TODO", "IN_PROGRESS", "DONE", "EXCUSED"]) {
    const task = { ...todo, status };
    assert.equal(taskMatches(task, "allTasks"), true);
    assert.equal(taskMatches(task, "remaining"), ["TODO", "IN_PROGRESS"].includes(status));
    assert.equal(taskMatches(task, "finished"), status === "DONE");
  }
});
