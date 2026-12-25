import test from "node:test";
import assert from "node:assert/strict";
import { readReminder, writeReminder } from "../lib/reminderStore.ts";

test("two accounts cannot restore each other's local reminder", () => {
  const records = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  try {
    Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: {
      getItem: k => records.get(k) ?? null,
      setItem: (k, v) => records.set(k, v),
      removeItem: k => records.delete(k)
    } });
    const value = { topic: "intention", due: 5000 };
    writeReminder("first", value);
    assert.equal(readReminder("second"), null);
    assert.deepEqual(JSON.parse(readReminder("first")), value);
    writeReminder("first", null);
    assert.equal(records.size, 0);
    Object.defineProperty(globalThis, "sessionStorage", { configurable: true, get() { throw Error("blocked"); } });
    assert.doesNotThrow(() => writeReminder("first", value));
    assert.equal(readReminder("first"), null);
  } finally {
    if (previous) Object.defineProperty(globalThis, "sessionStorage", previous);
    else delete globalThis.sessionStorage;
  }
});
