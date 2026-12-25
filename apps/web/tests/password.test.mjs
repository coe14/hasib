import assert from "node:assert/strict";
import test from "node:test";
import { passwordProblem } from "../lib/password.ts";

test("registration matches the API byte limit in English, Arabic and Amharic", () => {
  for (const letter of ["a", "ب", "ሀ"]) {
    const value = letter.repeat(72 / Buffer.byteLength(letter));
    assert.equal(passwordProblem(value, value), undefined);
    assert.equal(passwordProblem(value + letter, value + letter), "passwordHint");
    assert.equal(passwordProblem(value, value + " "), "mismatch");
  }
  assert.equal(passwordProblem("short", "short"), "passwordHint");
});
