export function serverConfig(env: NodeJS.ProcessEnv) {
  const port = env.PORT ?? "3000";
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535)
    throw new Error("Invalid PORT");
  const host = env.HOST?.trim() || "127.0.0.1";
  if (!env.JWT_SECRET || Buffer.byteLength(env.JWT_SECRET.trim()) < 32)
    throw new Error("Invalid JWT_SECRET");
  const database = URL.parse(env.DATABASE_URL ?? "");
  if (!database?.hostname || !["postgresql:", "postgres:"].includes(database.protocol))
    throw new Error("Invalid DATABASE_URL");

  for (const value of (env.WEB_ORIGIN ?? "").split(",")) {
    const origin = value.trim();
    if (!origin) continue;
    const url = URL.parse(origin);
    if (!url || url.origin !== origin || !["http:", "https:"].includes(url.protocol) ||
        (env.NODE_ENV === "production" && url.protocol !== "https:"))
      throw new Error("Invalid WEB_ORIGIN");
  }
  return { port: Number(port), host };
}
