import test from "node:test";
import assert from "node:assert/strict";
import { localDay, stepDay } from "../lib/day.ts";

test("planner uses the local calendar through midnight, leap days and year boundaries", () => {
  assert.equal(localDay(new Date(2026, 11, 31, 23, 59)), "2026-12-31");
  assert.equal(stepDay("2026-12-31", 1), "2027-01-01");
  assert.equal(stepDay("2024-03-01", -1), "2024-02-29");
});
