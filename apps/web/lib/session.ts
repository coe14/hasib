import { errorSchema, dailyPlanSchema, type DailyPlan } from "@hasib/shared/contracts";
import type { DonationDto, DonationHistory, DashboardDto, ReflectionDraft, SessionDto } from "@hasib/shared";

const key = "hasib.refreshToken";
const reasons: Record<number, string> = {
  400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found",
  409: "Conflict", 413: "Payload Too Large", 415: "Unsupported Media Type",
  429: "Too Many Requests", 500: "Internal Server Error", 503: "Service Unavailable"
};

export class ApiError extends Error {
  readonly code: string;
  readonly requestId?: string;

  constructor(status: number, requestId?: string) {
    super(reasons[status] ?? "Request unavailable");
    this.code = this.message.toUpperCase().replaceAll(" ", "_");
    this.requestId = requestId;
  }
}

async function failure(response: Response) {
  // A proxy may return HTML or diagnostic details. Only trust a validated reference.
  const result = errorSchema.safeParse(await response.json().catch(() => null));
  const ErrorType = response.status === 409 ? Conflict : ApiError;
  return new ErrorType(response.status, result.data?.requestId);
}

export class Conflict extends ApiError {}
export class Expired extends Error {}
export class InvalidCredentials extends Error {}

function post(action: string, body: object) {
  return fetch("/api/auth/" + action, {
    method: "POST", redirect: "error", cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(15000)
  });
}

async function tokens(response: Response): Promise<SessionDto> {
  if (!response.ok) throw await failure(response);
  const pair = await response.json().catch(() => null);
  if (typeof pair?.accessToken !== "string" || !pair.accessToken ||
      typeof pair.refreshToken !== "string" || !/^[a-f0-9]{64}$/.test(pair.refreshToken))
    throw new Error("Invalid session response");
  return pair;
}

async function revoke(refreshToken: string) {
  try { return (await post("logout", { refreshToken })).ok; }
  catch { return false; }
}

export class WebSession {
  private access = "";
  private refresh = "";
  private rotating?: Promise<void>;

  static restore() {
    try {
      sessionStorage.removeItem("hasib.accessToken");
      const saved = sessionStorage.getItem(key);
      if (saved && /^[a-f0-9]{64}$/.test(saved)) {
        const session = new WebSession();
        session.refresh = saved;
        return session;
      }
      sessionStorage.removeItem(key);
    } catch { /* Storage disabled. Allow in-memory sign-in. */ }
    return null;
  }

  static async register(input: { name: string; email: string; password: string }) {
    const response = await post("register", input);
    const session = new WebSession();
    session.save(await tokens(response));
    return session;
  }

  static async login(email: string, password: string) {
    const response = await post("login", { email, password });
    if (response.status === 401) throw new InvalidCredentials();
    const session = new WebSession();
    session.save(await tokens(response));
    return session;
  }

  private save(pair: SessionDto) {
    this.access = pair.accessToken;
    this.refresh = pair.refreshToken;
    try { sessionStorage.setItem(key, this.refresh); }
    catch { /* Keep this session in memory only. */ }
  }

  private clear() {
    this.access = this.refresh = "";
    try { sessionStorage.removeItem(key); } catch { /* Storage disabled. */ }
  }

  logout() {
    const current = this.refresh;
    this.clear();
    return current ? revoke(current) : Promise.resolve(true);
  }

  private async rotate() {
    const current = this.refresh;
    if (!current) throw new Expired();
    const response = await post("refresh", { refreshToken: current });
    if (response.status === 400 || response.status === 401) {
      if (this.refresh === current) this.clear();
      throw new Expired();
    }
    const next = await tokens(response);
    // Logout may finish before an in-flight rotation returns.
    if (!this.refresh) {
      void revoke(next.refreshToken);
      throw new Expired();
    }
    this.save(next);
  }

  private renew() {
    return this.rotating ??= this.rotate().finally(() => { this.rotating = undefined; });
  }

  dashboard() { return this.request<DashboardDto>("/dashboard"); }

  async plan(day: string, change?: DailyPlan) {
    return dailyPlanSchema.parse(await this.request("/plans/" + encodeURIComponent(day), change));
  }

  reflection(draft?: ReflectionDraft) {
    return this.request<ReflectionDraft>("/reflection", draft);
  }

  donations(type?: DonationDto["type"], cursor?: string) {
    const query = new URLSearchParams();
    if (type) query.set("type", type);
    if (cursor) query.set("cursor", cursor);
    return this.request<DonationHistory>("/donations" + (query.size ? "?" + query : ""));
  }

  draftDonation(type: DonationDto["type"], requestKey: string) {
    return this.request("/donations", { type }, requestKey);
  }

  advanceDonation(id: string, change: { status: "PLEDGED" } | { status: "RECEIPT_SUBMITTED"; receiptUrl: string }) {
    return this.request<DonationDto>("/donations/" + encodeURIComponent(id) + "/transition", change);
  }

  createItem(title: string, key: string, goalId?: string) {
    const path = goalId ? "/goals/" + encodeURIComponent(goalId) + "/tasks" : "/goals";
    return this.request(path, { title }, key);
  }

  changeTask(taskId: string, undo: boolean, key: string) {
    return this.request(undo ? "/rewards/undo" : "/rewards/ledger", { taskId }, key);
  }

  private async request<T>(path: string, body?: object, key?: string): Promise<T> {
    const restored = !this.access;
    if (restored) await this.renew();
    const request = () => fetch("/api" + path, {
      method: body ? "POST" : "GET",
      body: body && JSON.stringify(body),
      headers: {
        Authorization: "Bearer " + this.access,
        ...(body && { "Content-Type": "application/json" }),
        ...(key && { "Idempotency-Key": key })
      },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000)
    });
    const original = this.access;
    let response = await request();
    if (response.status === 401 && !restored) {
      if (original === this.access) await this.renew();
      if (!this.refresh) throw new Expired();
      response = await request();
    }
    if (response.status === 401) {
      void this.logout();
      throw new Expired();
    }
    if (!response.ok) throw await failure(response);
    if (!response.headers.get("content-type")?.includes("application/json")) throw new ApiError(502);
    return response.json().catch(() => { throw new ApiError(502); });
  }
}
