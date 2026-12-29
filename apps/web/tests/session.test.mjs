import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { Conflict, WebSession, Expired, InvalidCredentials } from "../lib/session.ts";

const pair = n => ({ accessToken: "test-" + n, refreshToken: String(n).repeat(64) });
const login = () => WebSession.login("test@example.invalid", "mock-input");
const original = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
const originalFetch = globalThis.fetch;
const saved = new Map();
const calls = [];
const replies = [];
const status = code => new Response(null, { status: code });

beforeEach(() => {
  saved.clear();
  calls.length = replies.length = 0;
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: {
    getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value),
    removeItem: key => saved.delete(key)
  } });
  globalThis.fetch = async (url, options) => {
    calls.push({ url, ...options });
    const reply = replies.shift();
    if (!reply) throw new Error("offline");
    return reply;
  };
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (original) Object.defineProperty(globalThis, "sessionStorage", original);
  else delete globalThis.sessionStorage;
});

test("invalid credentials leave no session", async () => {
  replies.push(status(401));
  await assert.rejects(login(), InvalidCredentials);
  assert.equal(WebSession.restore(), null);
});

test("reload rotates the refresh token and logout revokes the replacement", async () => {
  replies.push(Response.json(pair(1)), Response.json(pair(2)), Response.json({ goals: [] }), status(204));
  await login();
  assert.deepEqual([...saved.values()], [pair(1).refreshToken]);
  const restored = WebSession.restore();
  await restored.dashboard();
  assert.equal(calls[2].headers.Authorization, "Bearer test-2");
  assert.equal(await restored.logout(), true);
  assert.deepEqual(JSON.parse(calls[3].body), { refreshToken: pair(2).refreshToken });
  assert.equal(WebSession.restore(), null);
});

test("concurrent 401s share one rotation", async () => {
  replies.push(Response.json(pair(1)), status(401), status(401), Response.json(pair(2)),
    Response.json({}), Response.json({}));
  const session = await login();
  await Promise.all([session.dashboard(), session.dashboard()]);
  assert.equal(calls.filter(c => c.url.endsWith("/refresh")).length, 1);
});

test("a second 401 expires the session without looping", async () => {
  replies.push(Response.json(pair(1)), status(401), Response.json(pair(2)), status(401), status(204));
  await assert.rejects((await login()).dashboard(), Expired);
  assert.equal(calls.length, 5);
  assert.equal(WebSession.restore(), null);
});

test("offline restoration can retry but rejected refresh clears storage", async () => {
  replies.push(Response.json(pair(1)));
  await login();
  await assert.rejects(WebSession.restore().dashboard(), /offline/);
  replies.push(status(401));
  await assert.rejects(WebSession.restore().dashboard(), Expired);
  assert.equal(WebSession.restore(), null);
});

test("offline logout still clears storage", async () => {
  replies.push(Response.json(pair(1)));
  assert.equal(await (await login()).logout(), false);
  assert.equal(saved.size, 0);
});

test("logout during rotation prevents a late response restoring access", async () => {
  const deferred = Promise.withResolvers();
  replies.push(Response.json(pair(1)), deferred.promise, status(204), status(204));
  await login();
  const session = WebSession.restore();
  const pending = session.dashboard();
  await session.logout();
  deferred.resolve(Response.json(pair(2)));
  await assert.rejects(pending, Expired);
  assert.equal(saved.size, 0);
  assert.equal(JSON.parse(calls.at(-1).body).refreshToken, pair(2).refreshToken);
});

test("task retry preserves the request key and sends only the task ID", async () => {
  replies.push(Response.json(pair(1)), status(401), Response.json(pair(2)), Response.json({}));
  await (await login()).changeTask("task", true, "undo-1");
  for (const call of [calls[1], calls[3]]) {
    assert.equal(call.url, "/api/rewards/undo");
    assert.deepEqual(JSON.parse(call.body), { taskId: "task" });
    assert.equal(call.headers["Idempotency-Key"], "undo-1");
  }
});

test("registration restores a valid pair but never persists the password", async () => {
  const input = { name: "Local", email: "test@example.invalid", password: "mock-input" };
  replies.push(status(409), Response.json(pair(1)));
  await assert.rejects(WebSession.register(input), Conflict);
  assert.equal(WebSession.restore(), null);
  await WebSession.register(input);
  assert.equal(calls[1].url, "/api/auth/register");
  assert.deepEqual(JSON.parse(calls[1].body), input);
  assert.deepEqual([...saved.values()], [pair(1).refreshToken]);
  assert.ok(WebSession.restore());
});

test("the log uses the owner endpoint, forwards pagination and sends only voluntary record fields", async () => {
  replies.push(Response.json(pair(1)), Response.json({}), Response.json({}), Response.json({}), Response.json({}));
  const session = await login();
  await session.donations("CHARITY", "page/id");
  await session.draftDonation("FAMILY", "new-draft");
  await session.advanceDonation("record/1", { status: "PLEDGED" });
  const proof = { status: "RECEIPT_SUBMITTED", receiptUrl: "https://example.invalid/proof" };
  await session.advanceDonation("record/1", proof);
  assert.equal(calls[1].url, "/api/donations?type=CHARITY&cursor=page%2Fid");
  assert.equal(calls[2].headers["Idempotency-Key"], "new-draft");
  assert.deepEqual(JSON.parse(calls[2].body), { type: "FAMILY" });
  assert.equal(calls[3].url, "/api/donations/record%2F1/transition");
  assert.deepEqual(JSON.parse(calls[4].body), proof);
});

test("same-origin errors retain the correlation ID without relaying diagnostics", async () => {
  const requestId = crypto.randomUUID();
  replies.push(Response.json(pair(1)), Response.json({
    requestId, code: "INTERNAL_SERVER_ERROR", message: "private diagnostic"
  }, { status: 500 }), new Response("<html>proxy fallback</html>"));
  const session = await login();
  await assert.rejects(session.dashboard(), { requestId, code: "INTERNAL_SERVER_ERROR", message: "Internal Server Error" });
  await assert.rejects(session.dashboard(), /Request unavailable/);
  assert.deepEqual(calls.map(c => c.url), ["/api/auth/login", "/api/dashboard", "/api/dashboard"]);
});
