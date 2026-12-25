import { toByteArray } from "base64-js";
import {
  donationCreateSchema, donationTransitionSchema, goalCreateSchema, loginSchema,
  registerSchema, rewardCreateSchema, type DashboardDto, type DonationDto,
  type GoalDetailDto, type SessionDto,
} from "@hasib/shared";

import { clearSession, readSession, StorageError, writeSession, type StoredSession } from "./sessionStore";

declare const process: { env: { EXPO_PUBLIC_API_URL?: string } };

export class ApiError extends Error {
  constructor(readonly key: "invalidReceipt" | "configure" | "failed" | "invalid" | "expired" |
    "credentials" | "conflict" | "unreachable" | "logoutOffline") {
    super(key);
  }
}

export function apiBase(raw = process.env.EXPO_PUBLIC_API_URL): string {
  const input = raw?.trim();
  if (!input || !/^https?:\/\//i.test(input) || /[?#\\]/.test(input)) throw new ApiError("configure");
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new ApiError("configure");
  }
  const address = url.href.replace(/\/+$/, "");
  const local = /^http:\/\/(?:localhost|127\.0\.0\.1|\[::1\]|10\.0\.2\.2)(?::\d+)?\//.test(address);
  if ((!local && !address.startsWith("https://")) || /@/.test(address) || !address.endsWith("/api"))
    throw new ApiError("configure");
  return address;
}

// Only a scheduling hint. Authorization and expiry enforcement remain server-side.
function expired(token: string) {
  try {
    const payload = token.split(".")[1];
    if (!payload) return false;
    const bytes = toByteArray(payload.padEnd(Math.ceil(payload.length / 4) * 4, "="));
    const { exp } = JSON.parse(String.fromCharCode(...bytes));
    return typeof exp === "number" && exp * 1000 <= Date.now();
  } catch {
    return false;
  }
}

async function request<T>(base: string, path: string, body?: object, token?: string, key?: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const result = await fetch(base + path, {
      method: body ? "POST" : "GET",
      headers: {
        ...(body && { "Content-Type": "application/json" }),
        ...(key && { "Idempotency-Key": key }),
        ...(token && { Authorization: "Bearer " + token }),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    if (result.status === 401 || (path === "/auth/refresh" && [400, 403].includes(result.status)))
      throw new ApiError(path === "/auth/login" ? "credentials" : "expired");
    if (result.status === 409) throw new ApiError("conflict");
    if (!result.ok) throw new ApiError("failed");
    return result.status === 204 ? undefined as T : await result.json();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("unreachable");
  } finally {
    clearTimeout(timer);
  }
}

export async function signIn(email: string, password: string, name?: string) {
  const base = apiBase();
  const credentials = { email: email.trim(), password };
  const input = name === undefined ? loginSchema.safeParse(credentials)
    : registerSchema.safeParse({ ...credentials, name: name.trim() });
  if (!input.success) throw new ApiError("invalid");
  const { accessToken, refreshToken } = await request<SessionDto>(
    base, name === undefined ? "/auth/login" : "/auth/register", input.data);
  const session = { base, email: credentials.email, accessToken, refreshToken };
  await writeSession(session);
  return createClient(session);
}

export async function restoreSession() {
  const saved = await readSession();
  if (!saved) return;
  if (saved.base !== apiBase()) {
    await clearSession();
    return;
  }
  return createClient(saved);
}

function createClient(initial: StoredSession) {
  const { base, email } = initial;
  let session: StoredSession | undefined = initial;
  let refreshing: Promise<string> | undefined;
  let clearing: Promise<void> | undefined;

  function invalidate() {
    session = undefined;
    return clearing ??= clearSession();
  }

  async function rotate(previous: StoredSession) {
    try {
      const { accessToken, refreshToken } = await request<SessionDto>(
        base, "/auth/refresh", { refreshToken: previous.refreshToken });
      if (!session) return refreshToken;
      const next = { base, email, accessToken, refreshToken };
      await writeSession(next);
      if (session) session = next;
      return refreshToken;
    } catch (error) {
      if (error instanceof StorageError || (error instanceof ApiError && error.key === "expired")) {
        await invalidate();
      }
      throw error;
    }
  }

  async function call<T>(path: string, body?: object): Promise<T> {
    const key = path === "/rewards/ledger" ? Date.now().toString(36) + "-" + Math.random().toString(36).slice(2) : undefined;
    const previous = session;
    if (!previous) throw new ApiError("expired");
    if (!expired(previous.accessToken)) {
      try {
        return await request<T>(base, path, body, previous.accessToken, key);
      } catch (error) {
        if (!(error instanceof ApiError && error.key === "expired")) throw error;
      }
    }
    // Only the first 401 for a token pair rotates it. Late responses reuse the new pair.
    if (session === previous) {
      refreshing ??= rotate(previous).finally(() => { refreshing = undefined; });
      await refreshing;
    }
    if (!session) throw new ApiError("expired");
    try {
      return await request<T>(base, path, body, session.accessToken, key);
    } catch (error) {
      if (error instanceof ApiError && error.key === "expired") await invalidate();
      throw error;
    }
  }

  return {
    email,
    dashboard: () => call<DashboardDto>("/dashboard"),
    goals: () => call<GoalDetailDto[]>("/goals"),
    addGoal(title: string) {
      const input = goalCreateSchema.safeParse({ title: title.trim() });
      if (!input.success) throw new ApiError("invalid");
      return call("/goals", input.data);
    },
    complete: (taskId: string) => call("/rewards/ledger", rewardCreateSchema.parse({ taskId })),
    draft: (type: DonationDto["type"]) => call<DonationDto>("/donations", donationCreateSchema.parse({ type })),
    transition(id: string, change: { status: "PLEDGED" | "CANCELLED" } | { status: "RECEIPT_SUBMITTED"; receiptUrl: string }) {
      if (!["PLEDGED", "RECEIPT_SUBMITTED", "CANCELLED"].includes(change.status)) throw new ApiError("invalid");
      const input = donationTransitionSchema.safeParse(change);
      if (!input.success) throw new ApiError("invalidReceipt");
      return call<DonationDto>("/donations/" + encodeURIComponent(id) + "/transition", input.data);
    },
    async logout() {
      const previous = session?.refreshToken;
      session = undefined;
      // A pending SecureStore write must finish before the final deletion.
      const refreshToken = (await refreshing?.catch(() => undefined)) ?? previous;
      await clearSession();
      if (refreshToken) {
        try {
          await request<void>(base, "/auth/logout", { refreshToken });
        } catch {
          throw new ApiError("logoutOffline");
        }
      }
    },
  };
}

export type Client = Awaited<ReturnType<typeof signIn>>;
