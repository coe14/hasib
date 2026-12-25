import test from "node:test";
import assert from "node:assert/strict";
import { en } from "../../../packages/shared/src/web/en.ts";
import { am } from "../../../packages/shared/src/web/am.ts";
import { ar } from "../../../packages/shared/src/web/ar.ts";

test("new web copy has matching keys and native-script labels", () => {
  for (const [dictionary, script] of [[am, /\p{Script=Ethiopic}/u], [ar, /\p{Script=Arabic}/u]]) {
    assert.deepEqual(Object.keys(dictionary).sort(), Object.keys(en).sort());
    for (const key of Object.keys(en)) {
      assert.ok(en[key].trim());
      assert.match(dictionary[key], script);
    }
  }
});
