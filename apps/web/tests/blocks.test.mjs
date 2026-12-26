import test from "node:test";
import assert from "node:assert/strict";
import { upsert } from "../lib/blocks.ts";

const a = { id: crypto.randomUUID(), title: "Study", start: "09:00", end: "10:00" };
const b = { ...a, id: crypto.randomUUID(), title: " Tea ", start: "10:00", end: "10:15" };

test("allow adjacent blocks, sort by start, trim titles and replace edits", () => {
  const result = upsert([b], a);
  assert.deepEqual(result.map(item => item.id), [a.id, b.id]);
  assert.equal(upsert([a], b)[1].title, "Tea");
  assert.equal(upsert([a], { ...a, end: "11:30" }).length, 1);
});
test("prevent overlaps and invalid clock ranges without mutating the day", () => {
  const day = [a];
  assert.equal(upsert(day, { ...b, start: "08:00" }), "overlap");
  for (const patch of [{ title: " " }, { end: "24:00" }, { end: "09:00" }, { start: "10:15" }])
    assert.equal(upsert(day, { ...b, ...patch }), "badRange");
  assert.deepEqual(day, [a]);
});
