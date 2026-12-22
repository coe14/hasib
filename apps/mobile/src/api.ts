import {
  donationCreateSchema, donationTransitionSchema, goalCreateSchema, loginSchema,
  registerSchema, rewardCreateSchema, type DashboardDto, type DonationDto,
  type GoalDetailDto, type SessionDto,
} from "@hasib/shared";

declare const process: { env: { EXPO_PUBLIC_API_URL?: string } };
const base = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(readonly key: "invalidReceipt" | "configure" | "failed" | "invalid" | "expired" | "credentials" | "conflict") {
    super(key);
  }
}

async function request<T>(path: string, body?: object, token?: string): Promise<T> {
  if (!base || !/^https:\/\//i.test(base)) throw new ApiError("configure");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  const result = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: {
      ...(body && { "Content-Type": "application/json" }),
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: controller.signal,
  }).finally(() => clearTimeout(timer));
  if (result.status === 401) throw new ApiError(path === "/auth/login" ? "credentials" : "expired");
  if (result.status === 409) throw new ApiError("conflict");
  if (!result.ok) throw new ApiError("failed");
  return result.status === 204 ? undefined as T : result.json();
}

export async function signIn(email: string, password: string, name?: string) {
  const credentials = { email: email.trim(), password };
  const input = name === undefined ? loginSchema.safeParse(credentials)
    : registerSchema.safeParse({ ...credentials, name: name.trim() });
  if (!input.success) throw new ApiError("invalid");
  let session = await request<SessionDto>(name === undefined ? "/auth/login" : "/auth/register", input.data);
  // Credentials stay in memory. Parallel dashboard and goal reads share one token rotation.
  let refreshing: Promise<void> | undefined;
  async function call<T>(path: string, body?: object): Promise<T> {
    const token = session.accessToken;
    try {
      return await request<T>(path, body, token);
    } catch (error) {
      if (!(error instanceof ApiError && error.key === "expired")) throw error;
      if (session.accessToken === token) {
        refreshing ??= request<SessionDto>("/auth/refresh", { refreshToken: session.refreshToken })
          .then(next => { session = next; }).finally(() => { refreshing = undefined; });
        await refreshing;
      }
      return request<T>(path, body, session.accessToken);
    }
  }
  return {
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
    logout: () => request<void>("/auth/logout", { refreshToken: session.refreshToken }),
  };
}

export type Client = Awaited<ReturnType<typeof signIn>>;
