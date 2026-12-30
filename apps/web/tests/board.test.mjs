import test from "node:test";
import assert from "node:assert/strict";
import { board as en } from "../../../packages/shared/src/web/board.en.ts";
import { board as am } from "../../../packages/shared/src/web/board.am.ts";
import { board as ar } from "../../../packages/shared/src/web/board.ar.ts";

test("every dashboard label has native-script copy", () => {
  for (const [catalog, script] of [[am, /\p{Script=Ethiopic}/u], [ar, /\p{Script=Arabic}/u]]) {
    assert.deepEqual(Object.keys(catalog).sort(), Object.keys(en).sort());
    for (const key of Object.keys(en)) {
      assert.ok(en[key].trim());
      assert.match(catalog[key], script);
    }
  }
});
