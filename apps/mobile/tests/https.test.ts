import { expect, it, vi } from "vitest";
import { apiBase, restoreSession, signIn } from "../src/api";
import { readSession, writeSession } from "../src/sessionStore";

// Only the native device boundary is simulated. Requests go over verified TLS.
vi.mock("expo-secure-store", () => {
  const records = new Map<string, string>();
  return {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 7,
    getItemAsync: async (key: string) => records.get(key) ?? null,
    setItemAsync: async (key: string, value: string) => { records.set(key, value); },
    deleteItemAsync: async (key: string) => { records.delete(key); },
  };
});

declare const process: { env: Record<string, string | undefined> };
const live = it.runIf(process.env.HASIB_HTTPS_CHECK === "1");

live("HTTPS health, browser preflight and native access", async () => {
  const base = apiBase();
  expect(base).toMatch(/^https:\/\/127\.0\.0\.1:\d+\/api$/);
  const health = await fetch(base + "/health");
  expect(health.status).toBe(200);
  expect(await health.json()).toMatchObject({ ok: true, service: "hasib-api" });
  expect((await fetch(base + "/dashboard")).status).toBe(401);
  for (const origin of ["http://localhost:5173", "https://other.invalid"]) {
    const response = await fetch(base + "/auth/login", { method: "OPTIONS", headers: {
      Origin: origin, "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "authorization,content-type",
    } });
    const allowed = response.headers.get("access-control-allow-origin");
    if (origin === "http://localhost:5173") {
      expect(response.status).toBe(204);
      expect(allowed).toBe(origin);
      expect(response.headers.get("access-control-allow-headers")).toMatch(/authorization/i);
    } else expect(allowed).toBeNull();
  }
});

live("mobile login, restart, rotation, one task grant, all Sadaqah categories and logout", async () => {
  expect(apiBase()).toMatch(/^https:\/\/127\.0\.0\.1:\d+\/api$/);
  await signIn("device@example.invalid", process.env.HASIB_DEVICE_PASSWORD!);
  const saved = await readSession();
  if (!saved) throw new Error("Missing session");
  // Force the API to return a real 401 without waiting 15 minutes.
  await writeSession({ ...saved, accessToken: "invalid-for-test" });
  const client = await restoreSession();
  if (!client) throw new Error("Restore failed");
  const [dashboard, goals] = await Promise.all([client.dashboard(), client.goals()]);
  expect(dashboard.rewardsPoints).toBe(0);
  const rotated = await readSession();
  if (!rotated) throw new Error("Rotation failed");
  expect(rotated.refreshToken !== saved.refreshToken).toBe(true);
  const taskId = goals[0].milestones[0].tasks[0].id;
  await Promise.all([client.complete(taskId), client.complete(taskId)]);
  expect((await client.dashboard()).rewardsPoints).toBe(25);
  for (const type of ["MOSQUE", "CHARITY", "FAMILY"] as const) {
    const draft = await client.draft(type);
    await client.transition(draft.id, { status: "PLEDGED" });
    expect(() => client.transition(draft.id, { status: "RECEIPT_SUBMITTED", receiptUrl: "http://example.invalid" }))
      .toThrow("invalidReceipt");
    const receiptUrl = "https://example.invalid/receipt/" + type;
    const record = await client.transition(draft.id, { status: "RECEIPT_SUBMITTED", receiptUrl });
    expect(record).toMatchObject({ type, status: "RECEIPT_SUBMITTED", receipts: [{ receiptUrl }] });
  }
  expect((await client.dashboard()).recentSadaqah).toHaveLength(3);
  const replay = await fetch(apiBase() + "/auth/refresh", { method: "POST",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken: saved.refreshToken }) });
  expect(replay.status).toBe(401);

  const revoked = await fetch(apiBase() + "/dashboard", {
    headers: { Authorization: "Bearer " + rotated.accessToken }
  });
  expect(revoked.status).toBe(401);
  await client.logout();
  expect(await restoreSession()).toBeUndefined();
}, 15000);
