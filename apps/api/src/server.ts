import { once } from "node:events";
import { createApp } from "./app.js";
import { serverConfig } from "./config.js";
import { prisma } from "./lib/prisma.js";

process.env.NODE_ENV ??= "production";

async function start() {
  const { port, host } = serverConfig(process.env);
  await prisma.$connect();
  const server = createApp().listen(port, host);
  await once(server, "listening");
  console.log("HASIB API listening on port", port);

  let stopping = false;
  function shutdown() {
    if (stopping) return;
    stopping = true;
    const deadline = setTimeout(() => process.exit(1), 15000);
    deadline.unref();
    server.close(async error => {
      if (error) process.exitCode = 1;
      try { await prisma.$disconnect(); }
      catch { process.exitCode = 1; }
    });
  }
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}

start().catch(async () => {
  // Connection errors can contain credentials. Never print the raw exception.
  console.error("HASIB startup failed. Check HOST, PORT, WEB_ORIGIN, JWT_SECRET and database connectivity.");
  process.exitCode = 1;
  await prisma.$disconnect().catch(() => {});
});
