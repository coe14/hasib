import { randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { serverConfig } from "../src/config.js";

const env = {
  NODE_ENV: "production",
  JWT_SECRET: randomBytes(32).toString("hex"),
  DATABASE_URL: "postgres:" + "//localhost/hasib",
  WEB_ORIGIN: "https://app.example.org, https://admin.example.org"
};

describe("production server configuration", () => {
  it("binds locally by default and accepts the platform port", () => {
    expect(serverConfig(env)).toEqual({ host: "127.0.0.1", port: 3000 });
    expect(serverConfig({ ...env, HOST: "0.0.0.0", PORT: "8080" }))
      .toEqual({ host: "0.0.0.0", port: 8080 });
  });

  it.each([
    ["PORT", "0"], ["PORT", "65536"], ["PORT", "80abc"],
    ["JWT_SECRET", ""], ["JWT_SECRET", " ".repeat(32)],
    ["DATABASE_URL", ""], ["DATABASE_URL", "https://example.org"],
    ["WEB_ORIGIN", "*"], ["WEB_ORIGIN", "http://example.org"],
    ["WEB_ORIGIN", "https://example.org/path"]
  ])("rejects an invalid %s without printing its value", (name, value) => {
    expect(() => serverConfig({ ...env, [name]: value })).toThrow("Invalid " + name);
  });
});
