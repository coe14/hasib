import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { signAccessToken } from "../src/lib/auth.js";

// Opt in only on a local development database. Never reuse an application schema.
describe.skipIf(process.env.HASIB_PG_TEST !== "1")("PostgreSQL guardrails", () => {
  const schema = "hasib_test_" + randomBytes(12).toString("hex");
  let db: PrismaClient;
  let created = false;
  let app: ReturnType<typeof createApp>;
  const post = (id: string, path: string, body: object, key = randomBytes(16).toString("hex")) => request(app)
    .post("/api/" + path).set("Idempotency-Key", key).set("Authorization", "Bearer " + signAccessToken({ id })).send(body);

  beforeAll(async () => {
    const url = new URL(process.env.DATABASE_URL!);
    if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || url.pathname !== "/hasib")
      throw new Error("Expected local hasib database");
    url.searchParams.set("schema", schema);
    process.env.JWT_SECRET = randomBytes(32).toString("hex");
    db = new PrismaClient({ datasourceUrl: url.href });
    await db.$executeRawUnsafe('CREATE SCHEMA "' + schema + '"');
    created = true;
    const root = fileURLToPath(new URL("../../../", import.meta.url));
    execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
      cwd: root, env: { ...process.env, DATABASE_URL: url.href }, stdio: "pipe"
    });
    const [row] = await db.$queryRaw<{ name: string }[]>`SELECT current_schema() AS name`;
    expect(row.name).toBe(schema);
    app = createApp(db);
    for (const id of ["owner", "reviewer", "second"]) {
      await db.user.create({ data: { id, name: id, email: id + "@example.invalid",
        passwordHash: "disabled", role: id === "owner" ? "USER" : "ADMIN" } });
    }
  }, 30000);

  it("keeps plans private by day and rejects stale, overlapping or forged writes", async () => {
    const path = "plans/2026-12-29";
    const read = (id: string, target = path) => request(app).get("/api/" + target)
      .set("Authorization", "Bearer " + signAccessToken({ id }));
    const block = { id: crypto.randomUUID(), start: "09:00", end: "10:00", title: "Walk" };
    const input = { revision: 0, blocks: [block] };
    await request(app).get("/api/" + path).expect(401);
    await read("owner", "plans/2026-02-29").expect(400);
    await post("owner", path, { ...input, userId: "second" }).expect(400);
    await post("owner", path, { ...input, blocks: [block, { ...block, id: crypto.randomUUID() }] }).expect(400);
    await post("owner", path, input).expect(200);
    await post("owner", path, input).expect(200);
    expect((await read("owner")).body).toEqual({ ...input, revision: 1 });
    expect((await read("second")).body.blocks).toEqual([]);
    expect((await read("owner", "plans/2026-12-30")).body.blocks).toEqual([]);
    const writes = await Promise.all(["First", "Second"].map(title =>
      post("owner", path, { revision: 1, blocks: [{ ...block, title }] })));
    expect(writes.map(r => r.status).sort()).toEqual([200, 409]);
    const conflict = writes.find(r => r.status === 409)!;
    expect(conflict.body).toEqual({ code: "CONFLICT", message: "Conflict", requestId: conflict.headers["x-request-id"] });
    await post("owner", path, { revision: 2, blocks: [] }).expect(200);
    await post("owner", path, input).expect(409);
    expect((await read("owner")).body).toEqual({ revision: 3, blocks: [] });
  });

  it("isolates reflection drafts and refuses stale overwrites", async () => {
    const draft = { content: "first", revision: 0 };
    await post("owner", "reflection", draft).expect(200);
    await post("owner", "reflection", draft).expect(200);
    await post("owner", "reflection", { ...draft, content: "stale" }).expect(409);
    await post("second", "reflection", { ...draft, content: "private" }).expect(200);
    const read = await request(app).get("/api/reflection")
      .set("Authorization", "Bearer " + signAccessToken({ id: "owner" })).expect(200);
    expect(read.body).toEqual({ content: "first", revision: 1 });
  });

  it("persists owned goals and tasks and serializes retries", async () => {
    await post("owner", "goals", { title: "  " }).expect(400);
    const goal = await post("owner", "goals", { title: "  Reading  " }, "goal-1").expect(201);
    expect(goal.body.title).toBe("Reading");
    await post("owner", "goals", { title: "Reading" }, "goal-1").expect(200);
    const path = "goals/" + goal.body.id + "/tasks";
    const input = { title: "Read a chapter" };
    await post("second", path, input).expect(404);
    await post("owner", path, { ...input, weight: 200 }).expect(400);
    await post("owner", path, { title: " " }).expect(400);
    const writes = await Promise.all(["first", "first", "second"].map(key => post("owner", path, input, key)));
    expect(writes.map(r => r.status).sort()).toEqual([200, 201, 201]);
    await post("owner", path, { title: "Another" }, "first").expect(409);
    const read = await request(app).get("/api/dashboard")
      .set("Authorization", "Bearer " + signAccessToken({ id: "owner" })).expect(200);
    expect(read.body.tasks.filter((task: { goalId: string }) => task.goalId === goal.body.id)).toHaveLength(2);
    expect(await db.milestone.count({ where: { goalId: goal.body.id } })).toBe(1);
    expect(await db.auditLog.count({ where: { action: "TASK_CREATED" } })).toBe(2);
    await db.goal.update({ where: { id: goal.body.id }, data: { status: "ARCHIVED" } });
    await post("owner", path, input).expect(409);
  });

  afterAll(async () => {
    try {
      if (created) await db.$executeRawUnsafe('DROP SCHEMA "' + schema + '" CASCADE');
    } finally {
      await db?.$disconnect();
    }
  });

  it("commits one server-priced grant under concurrent retries", async () => {
    const goal = await db.goal.create({ data: { userId: "owner", title: "Test" } });
    const milestone = await db.milestone.create({ data: { goalId: goal.id, title: "Test", position: 1 } });
    const task = await db.task.create({ data: { milestoneId: milestone.id, title: "Test" } });
    await db.achievement.create({ data: { key: "task-completion", title: "Test", description: "Test", points: 37 } });
    const path = "rewards/ledger";
    await post("owner", path, { taskId: task.id, points: 999 }).expect(400);
    await post("second", path, { taskId: task.id }).expect(404);
    const responses = await Promise.all(Array.from({ length: 12 }, (_, i) =>
      post("owner", path, { taskId: task.id }, "retry-key-" + (i % 6))));
    expect(responses.filter(r => r.status === 201)).toHaveLength(1);
    expect(responses.filter(r => r.status === 200 && r.body.idempotent)).toHaveLength(11);
    const grants = await db.rewardLedger.findMany();
    expect(grants).toHaveLength(1);
    expect(grants[0]).toMatchObject({ points: 37, userId: "owner", idempotencyKey: "task:" + task.id });
    expect(responses.every(r => r.body.id === grants[0].id)).toBe(true);
    expect(await db.task.findUniqueOrThrow({ where: { id: task.id } })).toMatchObject({
      status: "DONE", completedAt: expect.any(Date)
    });
    expect(await db.auditLog.count({ where: { action: "REWARD_RECORDED", entityId: grants[0].id } })).toBe(1);
    const undo = "rewards/undo";
    await post("owner", undo, { taskId: task.id }, "retry-key-0").expect(409);
    await post("owner", undo, { taskId: task.id }, "reverse").expect(200);
    await post("owner", undo, { taskId: task.id }, "reverse").expect(200);
    expect(await db.rewardLedger.count({ where: { reversedAt: null } })).toBe(0);
    await post("owner", path, { taskId: task.id }, "retry-key-0").expect(409);
    await post("owner", path, { taskId: task.id }, "restore").expect(200);
    expect(await db.rewardLedger.count()).toBe(1);
    expect(await db.auditLog.count({ where: { action: "REWARD_REVERSED" } })).toBe(1);
    const log = await db.auditLog.findFirstOrThrow();
    await expect(db.auditLog.update({ where: { id: log.id }, data: { action: "changed" } })).rejects.toThrow(/append-only/);
    await expect(db.auditLog.delete({ where: { id: log.id } })).rejects.toThrow(/append-only/);
  }, 15000);

  it("isolates login families and blocks replay, missing keys and unauthorized reviews", async () => {
    const credentials = { email: "smoke@example.invalid", password: randomBytes(20).toString("hex") };
    const auth = (path: string, body: object) => request(app).post("/api/auth/" + path).send(body);
    const first = await auth("register", { ...credentials, name: "Smoke" }).expect(201);
    const other = await auth("login", credentials).expect(200);
    const rotate = (refreshToken: string) => auth("refresh", { refreshToken });
    const next = await rotate(first.body.refreshToken).expect(200);
    expect(next.body.refreshToken).not.toBe(first.body.refreshToken);
    await rotate(first.body.refreshToken).expect(401);
    await rotate(next.body.refreshToken).expect(401);
    await request(app).get("/api/dashboard").auth(next.body.accessToken, { type: "bearer" }).expect(401);
    await request(app).get("/api/admin/queue").auth(other.body.accessToken, { type: "bearer" }).expect(403);
    await request(app).post("/api/rewards/ledger").auth(other.body.accessToken, { type: "bearer" })
      .send({ taskId: "unknown" }).expect(400);
    await rotate(other.body.refreshToken).expect(200);
  });

  it("allows only a separate admin to reject a submitted receipt and locks the decision", async () => {
    const created = await post("owner", "donations", { type: "FAMILY" }).expect(201);
    const path = "donations/" + created.body.id + "/transition";
    const reject = { status: "REJECTED" };
    await post("reviewer", path, reject).expect(409);
    await post("owner", path, { status: "PLEDGED" }).expect(200);
    await post("owner", path, { status: "RECEIPT_SUBMITTED", receiptUrl: "https://example.invalid/r" }).expect(200);
    await post("owner", path, reject).expect(403);
    await post("reviewer", path, reject, "reject-once").expect(200);
    await post("reviewer", path, reject, "reject-once").expect(200);
    await post("reviewer", path, { status: "VERIFIED" }).expect(409);
  });

  it("rejects insecure submissions and refuses to verify an insecure legacy receipt", async () => {
    const { body } = await post("owner", "donations", { type: "CHARITY" }).expect(201);
    const path = "donations/" + body.id + "/transition";
    await post("owner", path, { status: "PLEDGED" }).expect(200);
    const receiptUrl = "http://example.invalid/receipt";
    await post("owner", path, { status: "RECEIPT_SUBMITTED", receiptUrl }).expect(400);
    await db.donation.update({
      where: { id: body.id },
      data: { status: "RECEIPT_SUBMITTED", receipts: { create: { receiptUrl } } }
    });
    await post("reviewer", path, { status: "VERIFIED" }).expect(409);
  });

  it.each(["MOSQUE", "CHARITY", "FAMILY"])("preserves %s receipts and requires another admin", async type => {
    const owner = type === "FAMILY" ? "second" : "owner";
    const { body } = await post(owner, "donations", { type }).expect(201);
    expect(body.type).toBe(type);
    const path = "donations/" + body.id + "/transition";
    await post("reviewer", path, { status: "PLEDGED" }).expect(404);
    await post(owner, path, { status: "PLEDGED" }).expect(200);
    await post(owner, path, { status: "RECEIPT_SUBMITTED" }).expect(400);
    const prior = await db.donationReceipt.create({ data: {
      donationId: body.id, receiptUrl: "https://example.invalid/prior"
    } });
    const receiptUrl = "https://example.invalid/current";
    await post(owner, path, { status: "RECEIPT_SUBMITTED", receiptUrl }).expect(200);
    const verify = { status: "VERIFIED" };
    await post(owner, path, verify).expect(403);
    await post("owner", path, verify).expect(403);
    const retries = await Promise.all([1, 2].map(() =>
      post("reviewer", path, verify, "verify-" + body.id).expect(200)));
    expect(retries[0].body).toEqual(retries[1].body);
    await post("reviewer", path, { status: "REJECTED" }).expect(409);
    const record = await db.donation.findUniqueOrThrow({ where: { id: body.id }, include: { receipts: true } });
    expect(record.status).toBe("VERIFIED");
    expect(record.receipts).toHaveLength(2);
    const log = await request(app).get("/api/donations").query({ type })
      .set("Authorization", "Bearer " + signAccessToken({ id: owner })).expect(200);
    expect(log.body.records.find((row: { id: string }) => row.id === body.id))
      .toMatchObject({ status: "VERIFIED", receipts: [{ receiptUrl: prior.receiptUrl }, { receiptUrl }] });
    expect(record.receipts).toEqual(expect.arrayContaining([prior, expect.objectContaining({ receiptUrl })]));
    const logs = await db.auditLog.findMany({ where: { entityId: body.id, actorId: "reviewer" } });
    expect(logs).toMatchObject([{ createdAt: expect.any(Date), metadata: { to: "VERIFIED" } }]);
  });

  it("pages an owner's history, excludes private fields and scopes cursors to the filter", async () => {
    const read = (id: string, query: object) => request(app).get("/api/donations").query(query)
      .set("Authorization", "Bearer " + signAccessToken({ id }));
    await request(app).get("/api/donations").expect(401);
    await read("owner", { type: "OTHER" }).expect(400);
    const userId = "reviewer";
    const input = { type: "MOSQUE", note: "not for display" };
    const first = await post(userId, "donations", input, "draft-once").expect(201);
    await post(userId, "donations", input, "draft-once").expect(200);
    await post(userId, "donations", { type: "FAMILY" }, "draft-once").expect(409);
    expect(await db.auditLog.count({ where: { action: "DONATION_CREATED", entityId: first.body.id } })).toBe(1);
    await db.donation.createMany({ data: Array.from({ length: 12 }, () => ({ userId, type: "MOSQUE" as const })) });
    const page = await read(userId, { type: "MOSQUE" }).expect(200);
    expect(page.headers["cache-control"]).toContain("no-store");
    expect(page.body.records).toHaveLength(12);
    const cursor = page.body.next;
    await read("owner", { cursor }).expect(404);
    await read(userId, { cursor, type: "FAMILY" }).expect(404);
    const tail = await read(userId, { cursor, type: "MOSQUE" }).expect(200);
    expect(tail.body.next).toBeNull();
    expect(tail.body.records).toHaveLength(1);
    expect(tail.body.records[0]).not.toHaveProperty("note");
    const records = [...page.body.records, ...tail.body.records];
    expect(new Set(records.map(row => row.id)).size).toBe(13);
  });

  it("seeds the disposable schema twice with stable records", async () => {
    const url = new URL(process.env.DATABASE_URL!);
    url.searchParams.set("schema", schema);
    const env = {
      ...process.env, DATABASE_URL: url.href, NODE_ENV: "development", ALLOW_DEV_SEED: "true",
      SEED_ADMIN_PASSWORD: randomBytes(24).toString("hex"),
      SEED_USER_PASSWORD: randomBytes(24).toString("hex"), SEED_REFLECTION_URL: ""
    };
    const root = fileURLToPath(new URL("../../../", import.meta.url));
    const seed = () => execFileSync(process.execPath, ["--experimental-strip-types", "prisma/seed.ts"],
      { env, cwd: root, stdio: "pipe" });
    const counts = () => Promise.all([db.user.count(), db.task.count(), db.habit.count(),
      db.adminQueueItem.count(), db.donation.count()]);
    seed();
    const first = await counts();
    expect(await db.habit.count({ where: { id: { in: ["seed-morning", "seed-evening"] } } })).toBe(2);
    seed();
    expect(await counts()).toEqual(first);
  }, 30000);
});
