import assert from "node:assert/strict";
import test from "node:test";
import { safeReceipt } from "../lib/receipt.ts";

test("receipt links keep a valid private query and show only the parsed host", () => {
  const url = safeReceipt("https://Example.invalid/receipt?ref=1");
  assert.equal(url.hostname, "example.invalid");
  assert.equal(url.search, "?ref=1");
});

test("unsafe legacy receipts cannot become clickable", () => {
  for (const value of ["http://example.invalid", "https:///example.invalid", "//example.invalid",
    "https://user@example.invalid", "javascript:alert(1)", "https://example.invalid/a b",
    "https://example.invalid/" + "a".repeat(2048)])
    assert.equal(safeReceipt(value), undefined);
});
