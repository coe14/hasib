import { checkPlanner } from "./planner.mjs";
import { checkGiving } from "./giving.mjs";
import { checkReminders } from "./reminders.mjs";
import { checkRegistration } from "./register.mjs";
import { checkEntry, checkNavigation } from "./entry.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

const port = Number(process.env.HASIB_TEST_PORT);
assert(Number.isInteger(port) && port > 0 && port < 65536);
const password = process.env.HASIB_DEVICE_PASSWORD;
assert(password);
delete process.env.HASIB_DEVICE_PASSWORD;
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, proxy: { "/api": "http://127.0.0.1:" + port } }
});
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("response", response => { if (response.status() === 429) errors.push("Rate limit reached"); });
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(server.resolvedUrls.local[0]);
  const origin = new URL(page.url()).origin;
  const denied = await page.request.get(origin + "/api/dashboard");
  assert.equal(denied.status(), 401);
  const requestId = denied.headers()["x-request-id"];
  assert.match(requestId, /^[a-f0-9-]{36}$/);
  assert.deepEqual(await denied.json(), { code: "UNAUTHORIZED", message: "Unauthorized", requestId });
  await checkEntry(page);
  await checkRegistration(page);
  await page.click(".login");
  await page.fill("[name=email]", "device@example.invalid");
  await page.fill("[name=password]", password);
  await page.click(".sign-in button[type=submit]");
  await page.waitForSelector(".completion-labels");
  const refresh = page.waitForResponse(r => r.url() === origin + "/api/auth/refresh");
  await page.reload();
  assert.equal((await refresh).status(), 200);
  await page.waitForSelector(".completion-labels");
  const goal = page.locator(".goal").filter({ hasText: "Reading" });
  const timer = page.locator(".focus button").first();
  const saved = page.locator(".reflection small");
  assert(["en", "am", "ar"].includes(process.env.HASIB_TEST_LANGUAGE));
  let total = 1; // The test API starts with one open task.
  for (const [lang, dir, start, savedLabel] of [
    ["en", "ltr", "Start", "Saved"], ["am", "ltr", "ጀምር", "ተቀምጧል"], ["ar", "rtl", "بدء", "تم الحفظ"]
  ]) {
    if (lang !== process.env.HASIB_TEST_LANGUAGE) continue;
    await page.setViewportSize({ width: lang === "en" ? 1366 : 375, height: 850 });
    await page.selectOption("#locale", lang);
    await page.waitForSelector("html[lang=" + lang + "][dir=" + dir + "]");
    await page.waitForSelector("textarea:enabled");
    assert.equal(await page.locator(".reminders").count(), 1);
    await checkNavigation(page);
    await checkPlanner(page);
    await checkReminders(page);
    await checkGiving(page, lang);
    assert.equal(await timer.innerText(), start);
    const title = "Reading " + lang;
    const row = goal.filter({ hasText: title });
    await page.locator(".card > .row > .add").click();
    await page.fill(".add-item input", "  ");
    await page.click(".add-item button[type=submit]");
    await page.waitForSelector(".add-item [role=alert]");
    assert.equal(await page.getAttribute(".add-item input", "aria-invalid"), "true");
    assert.equal(await page.getAttribute(".add-item input", "aria-describedby"), await page.getAttribute(".add-item [role=alert]", "id"));
    await page.fill(".add-item input", title);
    await page.click(".add-item button[type=submit]");
    await row.locator(".add").click();
    await row.locator("input").fill("Read a chapter");
    await row.locator("button[type=submit]").click();
    await row.locator(".habit button").waitFor();
    await page.reload();
    // Fail the first request before it reaches PostgreSQL. A refresh must restore the open row.
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await page.route("**/api/rewards/ledger", async route => {
      assert.deepEqual(Object.keys(route.request().postDataJSON()), ["taskId"]);
      assert(route.request().headers()["idempotency-key"]);
      await gate;
      await route.abort();
    }, { times: 1 });
    await row.locator(".habit button").click();
    try {
      await row.locator('[aria-busy=true] .done').waitFor();
      assert.equal(await row.locator("progress").evaluate(el => el.value), 0);
    } finally { release(); }
    await page.locator("#goals [role=alert] button").click();
    await row.locator(".habit button").click();
    total++;
    await page.waitForFunction(n => document.querySelector(".completion-labels bdi")?.textContent === "1 / " + n, total);
    assert.equal(await row.locator("progress").evaluate(el => el.value), 100);
    assert.equal(await page.locator(".intention progress").evaluate(el => el.value), Math.round(100 / total));
    const labels = await page.locator(".completion-labels > span").evaluateAll(items => items.map(el => {
      const {left,right,top,bottom} = el.getBoundingClientRect();
      return {left,right,top,bottom};
    }));
    const [a,b] = labels;
    assert(a.right <= b.left || b.right <= a.left || a.bottom <= b.top);
    await page.locator(".task-filter button").last().click();
    assert.equal(await row.locator(".done").count(), 1);
    await page.locator(".quick-undo").click();
    await page.waitForFunction(n => document.querySelector(".completion-labels bdi")?.textContent === "0 / " + n, total);
    assert.equal(await row.locator("progress").evaluate(el => el.value), 0);
    await timer.click();
    await page.waitForFunction(() => document.querySelector(".timer").textContent.startsWith("24:"));
    await timer.click();
    const paused = await page.innerText(".timer");
    await page.reload();
    assert.equal(await page.innerText(".timer"), paused);
    await timer.click();
    await page.reload();
    await page.waitForFunction(before => document.querySelector(".timer")?.textContent < before, paused);
    await page.locator(".focus button").last().click();
    assert.equal(await page.innerText(".timer"), "25:00");
    await page.waitForSelector("textarea:enabled");
    assert.equal(await page.getAttribute("textarea", "aria-describedby"), await saved.getAttribute("id"));
    await page.fill("textarea", title);
    await page.reload();
    await page.waitForFunction(text => document.querySelector("textarea")?.value === text, title);
    await page.waitForFunction(label => document.querySelector(".reflection small")?.textContent === label, savedLabel);
    await page.route("**/api/reflection", route => route.abort(), { times: 1 });
    await page.fill("textarea", title + " offline");
    await page.waitForSelector(".reflection button");
    await page.waitForFunction(label => document.querySelector(".reflection small")?.textContent === label, savedLabel);
    assert.equal(await saved.innerText(), savedLabel);
    await page.reload();
    await page.waitForSelector("textarea:enabled");
    assert.equal(await page.inputValue("textarea"), title + " offline");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    console.log("Passed dashboard workflow", lang, dir);
  }
  const logout = page.waitForResponse(r => r.url().endsWith("/auth/logout"));
  await page.click("header button");
  assert.equal((await logout).status(), 204);
  await page.reload();
  await page.waitForSelector(".login");
  assert.equal(await page.locator("[name=email]").count(), 0);
  assert.equal(await page.locator(".completion-labels").count(), 0);
  assert.equal(await page.locator(".giving").count(), 0);
  assert.deepEqual(errors, []);
  console.log("Passed logout and signed-out reload");
} finally {
  await browser?.close();
  server.httpServer.close();
}
