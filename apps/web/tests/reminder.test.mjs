import test from "node:test";
import assert from "node:assert/strict";
import { parseReminder, phase, schedule } from "../lib/reminder.ts";

test("no reminder by default, one deadline even if a background tab wakes late", () => {
  assert.equal(phase(null, 0), "off");
  const next = schedule("focus", 15, 10);
  assert.equal(next.due, 900010);
  assert.equal(phase(next, 900009), "waiting");
  assert.equal(phase(next, 900010), "due");
  assert.equal(phase(next, 990010), "due");
  assert.equal(phase(schedule(next.topic, 5, 990010), 990011), "waiting");
});

test("restore accepts only known topics with valid timestamps", () => {
  const entry = schedule("intention", 30);
  assert.deepEqual(parseReminder(JSON.stringify(entry)), entry);
  for (const bad of [null, "{", "null", '{"topic":"unknown","due":1}', '{"topic":"focus","due":-1}'])
    assert.equal(parseReminder(bad), null);
});
