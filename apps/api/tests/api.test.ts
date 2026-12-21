import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { signAccessToken } from "../src/lib/auth.js";

const user = { id: "user-1", name: "Demo", email: "demo@example.com", role: "USER", locale: "en", passwordHash: "hash" };
const admin = { id: "admin-1", name: "Admin", email: "admin@example.com", role: "ADMIN", locale: "en", passwordHash: "hash" };
function makeDb() {
  const reward = { id: "reward-1", userId: user.id, achievementId: "ach-1", idempotencyKey: "idemp-12345", points: 10, note: null, createdAt: new Date() };
  const donation = { id: "don-1", userId: user.id, type: "CHARITY", status: "DRAFT", createdAt: new Date(), updatedAt: new Date(), receipts: [] };
  return {
    user: { findUnique: async ({ where }: any) => where.id === user.id ? user : where.id === admin.id ? admin : null, create: async () => user },
    refreshToken: { create: async () => ({}), findUnique: async () => null, update: async () => ({}) },
    auditLog: { create: async ({ data }: any) => data },
    goal: { findMany: async () => [], create: async ({ data }: any) => ({ id: "goal-1", ...data }) },
    task: { findMany: async () => [] }, habit: { findMany: async () => [] },
    focusSession: { aggregate: async () => ({ _sum: { minutes: 0 } }) }, rewardLedger: { aggregate: async () => ({ _sum: { points: 0 } }), findUnique: async ({ where }: any) => where.idempotencyKey === reward.idempotencyKey ? reward : null, create: async ({ data }: any) => ({ ...reward, ...data }) },
    achievement: { findUnique: async () => ({ id: "c123456789012345678901234", key: "first", points: 10 }) },
    donation: { findMany: async () => [], create: async ({ data }: any) => ({ ...donation, ...data }), findFirst: async () => donation, update: async ({ data }: any) => ({ ...donation, ...data, status: data.status, receipts: data.receipts?.create ? [{ receiptUrl: data.receipts.create.receiptUrl }] : [] }) },
    adminQueueItem: { findMany: async () => [{ id: "queue-1", status: "OPEN" }] }
  } as any;
}

describe("HASIB API guardrails", () => {
  let db: any;
  beforeEach(() => { db = makeDb(); });
  it("registers a user and returns bearer plus refresh tokens", async () => { const response = await request(createApp(db)).post("/api/auth/register").send({ name: "New User", email: "new@example.com", password: "StrongPass123!" }); expect(response.status).toBe(201); expect(response.body.accessToken).toEqual(expect.any(String)); expect(response.body.refreshToken).toEqual(expect.any(String)); });
  it("rejects protected routes without a bearer token", async () => { const response = await request(createApp(db)).get("/api/dashboard"); expect(response.status).toBe(401); });
  it("enforces ADMIN RBAC on the admin queue", async () => { const response = await request(createApp(db)).get("/api/admin/queue").set("Authorization", `Bearer ${signAccessToken(user as any)}`); expect(response.status).toBe(403); });
  it("allows ADMIN access to the admin queue", async () => { const response = await request(createApp(db)).get("/api/admin/queue").set("Authorization", `Bearer ${signAccessToken(admin as any)}`); expect(response.status).toBe(200); });
  it("returns the existing reward when the idempotency key is replayed", async () => { const response = await request(createApp(db)).post("/api/rewards/ledger").set("Authorization", `Bearer ${signAccessToken(user as any)}`).send({ achievementId: "c123456789012345678901234", idempotencyKey: "idemp-12345", points: 10 }); expect(response.status).toBe(200); expect(response.body.idempotent).toBe(true); });
  it("permits a valid donation transition and rejects an invalid one", async () => { const app = createApp(db); const auth = { Authorization: `Bearer ${signAccessToken(user as any)}` }; const valid = await request(app).post("/api/donations/don-1/transition").set(auth).send({ status: "PLEDGED" }); expect(valid.status).toBe(200); db.donation.findFirst = async () => ({ id: "don-1", userId: user.id, type: "CHARITY", status: "VERIFIED", createdAt: new Date(), updatedAt: new Date(), receipts: [] }); const invalid = await request(app).post("/api/donations/don-1/transition").set(auth).send({ status: "PLEDGED" }); expect(invalid.status).toBe(409); });
});
