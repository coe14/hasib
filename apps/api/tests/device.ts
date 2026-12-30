// Development-only launcher. Run from apps/api with the root .env loaded.
import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { createServer as http } from "node:http";
import { resolve } from "node:path";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import express from "express";
import { createApp } from "../src/app.js";

const preview = process.argv.includes("--preview-web");
const web = process.argv.includes("--check-web");
const host = "127.0.0.1";
const email = "device@example.invalid";

async function main(locale?: string) {
  const port = preview ? Number(process.env.HASIB_PREVIEW_PORT ?? "5174") : 3000;
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid preview port");
  const url = new URL(process.env.DATABASE_URL ?? "");
  if (!["localhost", host, "[::1]"].includes(url.hostname) || url.pathname !== "/hasib" ||
      url.searchParams.has("host") || process.env.NODE_ENV === "production")
    throw new Error("Expected local development database hasib");
  const password = web ? randomBytes(24).toString("hex") : process.env.HASIB_DEVICE_PASSWORD;
  if (!password || password.length < 14 || bcrypt.truncates(password))
    throw new Error("Set a disposable HASIB_DEVICE_PASSWORD in the ignored root .env (14+ characters, max 72 bytes).");

  const schema = "hasib_device_" + randomBytes(12).toString("hex");
  url.searchParams.set("schema", schema);
  const db = new PrismaClient({ datasourceUrl: url.href });
  process.env.JWT_SECRET = randomBytes(48).toString("hex");
  process.env.WEB_ORIGIN = "http://localhost:5173";
  const app = createApp(db);
  let created = false;
  let server: ReturnType<typeof http> | undefined;
  try {
    await db.$executeRawUnsafe('CREATE SCHEMA "' + schema + '"');
    created = true;
    execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
      cwd: resolve("../.."), env: { ...process.env, DATABASE_URL: url.href }, stdio: "pipe"
    });
    const [row] = await db.$queryRaw<{ name: string }[]>`SELECT current_schema() AS name`;
    if (row.name !== schema) throw new Error("Unexpected schema");
    await db.achievement.create({ data: {
      key: "task-completion", title: "Task completed", description: "Device test", points: 25
    } });
    await db.user.create({ data: {
      name: "Device test", email, passwordHash: await bcrypt.hash(password, 12),
      goals: { create: { title: "Try HASIB", milestones: { create: {
        title: "Getting started", position: 1, tasks: { create: { title: "Review today’s plan" } }
      } } } }
    } });

    if (web) {
      server = http(app);
      server.listen(0, host);
      await once(server, "listening");
      const address = server.address();
      if (!address || typeof address === "string") throw new Error("Missing port");
      const browserEnv = { ...process.env };
      for (const key of Object.keys(browserEnv)) {
        if (/PASSWORD|SECRET|TOKEN|DATABASE_URL|API_KEY/i.test(key)) delete browserEnv[key];
      }
      const child = spawn(process.execPath, ["tests/dashboard.mjs"], {
        cwd: resolve("../web"), stdio: "inherit", windowsHide: true,
        env: { ...browserEnv, HASIB_TEST_LANGUAGE: locale, HASIB_DEVICE_PASSWORD: password, HASIB_TEST_PORT: String(address.port) }
      });
      const [status] = await once(child, "exit");
      if (status !== 0) process.exitCode = 1;
    } else {
      server = http(preview ? express().use(express.static(resolve("../web/dist"))).use(app) : app);
      server.listen(port, host);
      await once(server, "listening");
      console.log("Device API ready at http://" + host + ":" + port + "/api/health. Press Ctrl+C to discard test data.");
      await new Promise<void>(done => {
        process.once("SIGINT", done);
        process.once("SIGTERM", done);
      });
    }
  } finally {
    if (server?.listening) await new Promise<void>(done => server!.close(() => done()));
    try {
      if (created) await db.$executeRawUnsafe('DROP SCHEMA "' + schema + '" CASCADE');
    } finally {
      await db.$disconnect();
    }
  }
}

async function run() {
  if (!web) return main();
  // Each language runs the complete browser workflow against a fresh schema and server.
  for (const locale of ["en", "am", "ar"]) {
    await main(locale);
    if (process.exitCode) break;
  }
}

run().catch(error => {
  const message = error instanceof Error ? error.message : "";
  console.error(message.startsWith("Set a disposable") ? message :
    "Device API failed. Check local PostgreSQL, generated Prisma Client, and the selected port.");
  process.exitCode = 1;
});
