import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as secure from "expo-secure-store";
import { apiBase, restoreSession, signIn } from "../src/api";
import { readSession, StorageError } from "../src/sessionStore";

vi.mock("expo-secure-store", () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 7,
  getItemAsync: vi.fn(),
  setItemAsync: vi.fn(),
  deleteItemAsync: vi.fn(),
}));

const base = "https://example.invalid/api";
const email = "demo@example.invalid";
const pair = { accessToken: "first", refreshToken: "first-refresh" };
const rotated = { accessToken: "second", refreshToken: "second-refresh" };
const ok = (data: unknown) => Response.json(data);
const unauthorized = () => new Response(null, { status: 401 });
const send = vi.fn<typeof fetch>();
const device = new Map<string, string>();

beforeEach(() => {
  vi.resetAllMocks();
  device.clear();
  vi.stubEnv("EXPO_PUBLIC_API_URL", base);
  vi.stubGlobal("fetch", send);
  vi.mocked(secure.getItemAsync).mockImplementation(async key => device.get(key) ?? null);
  vi.mocked(secure.setItemAsync).mockImplementation(async (key, value) => { device.set(key, value); });
  vi.mocked(secure.deleteItemAsync).mockImplementation(async key => { device.delete(key); });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function login(tokens = pair) {
  send.mockResolvedValueOnce(ok(tokens));
  return signIn(email, "fixture-input");
}

describe("secure sessions", () => {
  it("restores the pair after a restart without saving the password", async () => {
    expect(await restoreSession()).toBeUndefined();
    await login();
    expect(device.size).toBe(1);
    expect(await readSession()).toEqual({ base, email, ...pair });
    const restored = await restoreSession();
    expect(restored?.email).toBe(email);
    send.mockResolvedValueOnce(ok([]));
    await restored!.goals();
    expect(send.mock.lastCall?.[1]?.headers).toMatchObject({ Authorization: "Bearer first" });
  });

  it("deletes a malformed record and rejects a different API origin", async () => {
    await login();
    vi.mocked(secure.getItemAsync).mockResolvedValueOnce("{");
    expect(await restoreSession()).toBeUndefined();
    expect(device.size).toBe(0);
    await login();
    vi.stubEnv("EXPO_PUBLIC_API_URL", "https://other.invalid/api");
    expect(await restoreSession()).toBeUndefined();
    expect(device.size).toBe(0);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("rotates expired access before the first protected request", async () => {
    // The synthetic payload contains only an expiry in the past.
    await login({ ...pair, accessToken: "test.eyJleHAiOjF9.test" });
    const client = await restoreSession();
    send.mockResolvedValueOnce(ok(rotated)).mockResolvedValueOnce(ok([]));
    await client!.goals();
    expect(send.mock.calls.map(([url]) => url)).toEqual([
      base + "/auth/login", base + "/auth/refresh", base + "/goals",
    ]);
    expect(await readSession()).toMatchObject(rotated);
  });

  it("shares refresh across concurrent 401s and retries with the new pair", async () => {
    const client = await login();
    send.mockResolvedValueOnce(unauthorized()).mockResolvedValueOnce(unauthorized())
      .mockResolvedValueOnce(ok(rotated)).mockImplementation(async () => ok([]));
    await Promise.all([client.dashboard(), client.goals()]);
    expect(send).toHaveBeenCalledTimes(6);
    expect(send.mock.calls[3][0]).toBe(base + "/auth/refresh");
    expect(JSON.parse(String(send.mock.calls[3][1]?.body))).toEqual({ refreshToken: pair.refreshToken });
    for (const [, init] of send.mock.calls.slice(4))
      expect(init?.headers).toMatchObject({ Authorization: "Bearer second" });
    expect(await readSession()).toEqual({ ...rotated, email, base });
    expect(secure.setItemAsync).toHaveBeenCalledTimes(2);
  });

  it.each([true, false])("clears credentials after rejection without looping (refresh accepted: %s)", async accepted => {
    const client = await login();
    send.mockResolvedValueOnce(unauthorized()).mockResolvedValueOnce(accepted ? ok(rotated) : unauthorized())
      .mockResolvedValueOnce(unauthorized());
    await expect(client.dashboard()).rejects.toMatchObject({ key: "expired" });
    expect(await restoreSession()).toBeUndefined();
    await expect(client.goals()).rejects.toMatchObject({ key: "expired" });
    expect(send).toHaveBeenCalledTimes(accepted ? 4 : 3);
  });

  it("retains the stored session on a transient refresh failure", async () => {
    const client = await login();
    send.mockResolvedValueOnce(unauthorized()).mockRejectedValueOnce(new TypeError());
    await expect(client.goals()).rejects.toMatchObject({ key: "unreachable" });
    expect(await readSession()).toMatchObject(pair);
  });

  it("fails closed if the rotated pair cannot be stored", async () => {
    const client = await login();
    vi.mocked(secure.setItemAsync).mockRejectedValueOnce(new Error());
    send.mockResolvedValueOnce(unauthorized()).mockResolvedValueOnce(ok(rotated));
    await expect(client.goals()).rejects.toBeInstanceOf(StorageError);
    expect(device.size).toBe(0);
  });

  it("removes local tokens even if server logout is offline", async () => {
    const client = await login();
    send.mockRejectedValueOnce(new TypeError());
    await expect(client.logout()).rejects.toMatchObject({ key: "logoutOffline" });
    expect(await restoreSession()).toBeUndefined();
    await expect(client.goals()).rejects.toMatchObject({ key: "expired" });
  });

  it("does not resurrect a session when logout overlaps a rotation", async () => {
    const client = await login();
    let finish!: (response: Response) => void;
    const pending = new Promise<Response>(resolve => { finish = resolve; });
    send.mockResolvedValueOnce(unauthorized()).mockReturnValueOnce(pending)
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const read = expect(client.goals()).rejects.toMatchObject({ key: "expired" });
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(3));
    const logout = client.logout();
    finish(ok(rotated));
    await Promise.all([read, logout]);
    expect(send.mock.lastCall?.[0]).toBe(base + "/auth/logout");
    expect(JSON.parse(String(send.mock.lastCall?.[1]?.body))).toEqual({ refreshToken: rotated.refreshToken });
    expect(device.size).toBe(0);
  });

  it("keeps task claims and receipt validation intact after restoration", async () => {
    await login();
    const client = (await restoreSession())!;
    send.mockResolvedValueOnce(ok({}));
    await client.complete("task-1");
    expect(JSON.parse(String(send.mock.lastCall?.[1]?.body))).toEqual({ taskId: "task-1" });
    expect(() => client.transition("record", { status: "RECEIPT_SUBMITTED", receiptUrl: "http://example.invalid" }))
      .toThrow("invalidReceipt");
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("rejects invalid credentials without starting a refresh", async () => {
    send.mockResolvedValueOnce(unauthorized());
    await expect(signIn(email, "fixture-input")).rejects.toMatchObject({ key: "credentials" });
    expect(send).toHaveBeenCalledTimes(1);
    expect(device.size).toBe(0);
  });

  it("validates API addresses and allows HTTP only on local development hosts", () => {
    for (const raw of ["", "http://example.invalid/api", "http://localhost.example.invalid/api",
      "https://name@example.invalid/api", "https://example.invalid/api?foo=1", "https://example.invalid"])
      expect(() => apiBase(raw)).toThrow("configure");
    expect(apiBase(base + "/")).toBe(base);
    for (const host of ["localhost", "127.0.0.1", "10.0.2.2", "[::1]"]) {
      const address = "http://" + host + ":3000/api";
      expect(apiBase(address)).toBe(address);
    }
  });
});
