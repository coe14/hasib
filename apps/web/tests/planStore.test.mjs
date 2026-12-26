import test from "node:test";
import assert from "node:assert/strict";
import { planKey, readPlan, writePlan } from "../lib/planStore.ts";

test("time blocks are isolated by tab, owner and calendar day", t => {
  const items = new Map();
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: {
    getItem: key => items.get(key), setItem: (key,v) => items.set(key,v), removeItem: key => items.delete(key)
  } });
  t.after(() => { delete globalThis.sessionStorage; });
  const key = planKey("a", "2026-12-31");
  assert(writePlan(key, ["walk"]));
  assert.deepEqual(readPlan(key), ["walk"]);
  assert.deepEqual(readPlan(planKey("b", "2026-12-31")), []);
  assert.deepEqual(readPlan(planKey("a", "2027-01-01")), []);
  assert(writePlan(key, []));
  assert.equal(items.size, 0);
  items.set(key, "{");
  assert.equal(readPlan(key), null);
  sessionStorage.setItem = () => { throw new Error("Full"); };
  assert.equal(writePlan(key, ["read"]), false);
});
