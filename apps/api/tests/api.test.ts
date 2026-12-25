import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { signAccessToken } from "../src/lib/auth.js";

it("only allows explicitly configured browser origins", async () => {
  const origin = "https://app.example.org";
  const preflight = () => request(createApp()).options("/api/dashboard").set("Origin", origin);
  try {
    vi.stubEnv("WEB_ORIGIN", undefined);
    expect((await preflight()).headers["access-control-allow-origin"]).toBeUndefined();
    vi.stubEnv("WEB_ORIGIN", "https://other.example.org");
    expect((await preflight()).headers["access-control-allow-origin"]).toBeUndefined();
    vi.stubEnv("WEB_ORIGIN", "https://other.example.org, " + origin);
    await preflight().expect("Access-Control-Allow-Origin", origin);
  } finally {
    vi.unstubAllEnvs();
  }
});

const user = { id: "user-1", name: "Demo", email: "demo@example.com", role: "USER", locale: "en", passwordHash: "hash" };
const admin = { id: "admin-1", name: "Admin", email: "admin@example.com", role: "ADMIN", locale: "en", passwordHash: "hash" };
function makeDb() {
  const rewards = new Map<string, any>();
  let done = false;
  const donation = { id: "don-1", userId: user.id, type: "CHARITY", status: "DRAFT", createdAt: new Date(), updatedAt: new Date(), receipts: [] };
  return {
    $queryRaw: async () => [],
    mutationKey: { createMany: async () => ({ count: 1 }) },
    async $transaction(callback: (tx: any) => Promise<unknown>) { return callback(this); },
    user: { findUnique: async ({ where }: any) => where.id === user.id ? user : where.id === admin.id ? admin : null, create: async () => user },
    refreshToken: { create: async () => ({}), findUnique: async () => null, update: async () => ({}) },
    auditLog: { create: async ({ data }: any) => data },
    goal: { findMany: async () => [], create: async ({ data }: any) => ({ id: "goal-1", ...data }) },
    task: {
      findMany: async () => [],
      findFirst: async ({ where }: any) => where.milestone.goal.userId === user.id && where.id === "t1"
        ? { id: "t1", status: done ? "DONE" : "TODO" } : null,
      updateMany: async () => {
        if (done) return { count: 0 };
        done = true;
        return { count: 1 };
      }
    }, habit: { findMany: async () => [] },
    focusSession: { aggregate: async () => ({ _sum: { minutes: 0 } }) }, rewardLedger: {
      aggregate: async () => ({ _sum: { points: 0 } }),
      findUnique: async ({ where }: any) => rewards.get(where.idempotencyKey),
      create: async ({ data }: any) => {
        if (rewards.has(data.idempotencyKey)) throw new Error("Duplicate grant");
        const entry = { id: "reward-1", ...data };
        rewards.set(data.idempotencyKey, entry);
        return entry;
      }
    },
    achievement: { findUnique: async () => ({ id: "c123456789012345678901234", key: "first", points: 10 }) },
    donation: { findMany: async () => [], create: async ({ data }: any) => ({ ...donation, ...data }), findFirst: async () => donation, update: async ({ data }: any) => ({ ...donation, ...data, status: data.status, receipts: data.receipts?.create ? [{ receiptUrl: data.receipts.create.receiptUrl }] : [] }) },
    adminQueueItem: { findMany: async () => [{ id: "queue-1", status: "OPEN" }] }
  } as any;
}

describe("HASIB API guardrails", () => {
  let db: any;
  beforeEach(() => { process.env.JWT_SECRET = randomBytes(32).toString('hex'); db = makeDb(); });
  it("registers a user and returns bearer plus refresh tokens", async () => { const response = await request(createApp(db)).post("/api/auth/register").send({ name: "New User", email: "new@example.com", password: "StrongPass123!" }); expect(response.status).toBe(201); expect(response.body.accessToken).toEqual(expect.any(String)); expect(response.body.refreshToken).toEqual(expect.any(String)); });
  it("rejects protected routes without a bearer token", async () => { const response = await request(createApp(db)).get("/api/dashboard"); expect(response.status).toBe(401); });
  it("enforces ADMIN RBAC on the admin queue", async () => { const response = await request(createApp(db)).get("/api/admin/queue").set("Authorization", `Bearer ${signAccessToken(user as any)}`); expect(response.status).toBe(403); });
  it("allows ADMIN access to the admin queue", async () => { const response = await request(createApp(db)).get("/api/admin/queue").set("Authorization", `Bearer ${signAccessToken(admin as any)}`); expect(response.status).toBe(200); });
  it("issues server points once for an owned task even with different retry keys", async () => {
    const app = createApp(db);
    const earn = (actor: typeof user, body: object, key = randomBytes(16).toString("hex")) => request(app).post("/api/rewards/ledger")
      .set("Idempotency-Key", key).set("Authorization", "Bearer " + signAccessToken(actor)).send({ taskId: "t1", ...body });
    await earn(user, { points: 999 }).expect(400);
    await earn(admin, {}).expect(404);
    await earn(user, { idempotencyKey: "body-key" }).expect(400);
    const first = await earn(user, {}, "request-1").expect(201);
    expect(first.body.points).toBe(10);
    const retry = await earn(user, {}, "request-2").expect(200);
    expect(retry.body).toMatchObject({ id: first.body.id, idempotent: true });
  });

  it("requires a receipt and a separate administrator for verification", async () => {
    const app = createApp(db);
    const change = (actor: typeof user, body: object) => request(app).post("/api/donations/don-1/transition")
      .set("Idempotency-Key", randomBytes(16).toString("hex")).set("Authorization", "Bearer " + signAccessToken(actor)).send(body);
    const receiptUrl = "https://example.org/test";
    const verify = { status: "VERIFIED" };
    const submission = { status: "RECEIPT_SUBMITTED" };
    db.donation.findFirst = async () => ({ id: "don-1", userId: user.id, status: "PLEDGED", receipts: [] });
    await change(user, submission).expect(400);
    await change(user, { ...submission, receiptUrl }).expect(200);
    const pending = { id: "don-1", userId: user.id, ...submission, receipts: [{ receiptUrl }] };
    db.donation.findFirst = async () => pending;
    await change(user, verify).expect(403);
    await change(admin, verify).expect(200);
    db.donation.findFirst = async () => ({ ...pending, userId: admin.id });
    await change(admin, verify).expect(403);
    db.donation.findFirst = async () => ({ ...pending, receipts: [] });
    await change(admin, verify).expect(409);
  });
  it("permits a valid donation transition and rejects an invalid one", async () => { const app = createApp(db); const auth = { Authorization: `Bearer ${signAccessToken(user as any)}` }; const valid = await request(app).post("/api/donations/don-1/transition").set(auth).send({ status: "PLEDGED" }); expect(valid.status).toBe(200); db.donation.findFirst = async () => ({ id: "don-1", userId: user.id, type: "CHARITY", status: "VERIFIED", createdAt: new Date(), updatedAt: new Date(), receipts: [] }); const invalid = await request(app).post("/api/donations/don-1/transition").set(auth).send({ status: "PLEDGED" }); expect(invalid.status).toBe(409); });
});

it("correlates parser failures and missing routes without reflecting input", async () => {
  const app = createApp(makeDb() as any);
  for (const response of [
    await request(app).post("/api/auth/login").type("json").send("{").expect(400),
    await request(app).get("/missing").expect(404)
  ]) {
    expect(response.body).toEqual({
      code: expect.any(String), message: expect.any(String), requestId: response.headers["x-request-id"]
    });
    expect(response.body.requestId).toBeTruthy();
  }
});
