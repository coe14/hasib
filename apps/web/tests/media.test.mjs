import test from "node:test";
import assert from "node:assert/strict";
import { mediaDestination } from "../lib/media.ts";

test("the local media library uses its own origin and production respects a configured HTTPS origin", () => {
  assert.equal(mediaDestination("http://localhost:5173"), "http://127.0.0.1:5187/");
  assert.equal(mediaDestination("https://app.example", "https://media.example"), "https://media.example/");
});

test("media navigation rejects insecure links, credentials and URL parameters", () => {
  for (const input of ["javascript:void(0)", "http://media.example", "https://user@media.example",
    "https://media.example/?data=1", "https://media.example/#account"])
    assert.equal(mediaDestination("https://app.example", input), undefined);
});

test("production keeps the library off the account origin", () => {
  assert.equal(mediaDestination("https://app.example"), undefined);
  assert.equal(mediaDestination("https://app.example", "https://app.example/library/"), undefined);
});

test("both media links can use a dedicated library path without carrying account state", () => {
  const origin = "https://app.example";
  assert.equal(mediaDestination(origin, "https://media.example/library/"), "https://media.example/library/");
  assert.equal(mediaDestination(origin, "https://APP.example:443/library/"), undefined);
  assert.equal(mediaDestination(origin, "/library/"), undefined);
});
