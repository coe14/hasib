import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";

export async function checkRegistration(page) {
  for (const code of ["en", "am", "ar"]) {
    await page.selectOption("#locale", code);
    await page.click("footer .register");
    await page.waitForSelector("dialog[open] input[name=name]");
    assert.equal(await page.locator("dialog").evaluate(el => getComputedStyle(el).direction), code === "ar" ? "rtl" : "ltr");
    await page.keyboard.press("Escape");
    await page.waitForSelector("dialog form", { state: "detached" });
  }
  await page.click("footer .register");
  const dialog = page.locator("dialog");
  const password = randomBytes(20).toString("hex");
  await dialog.locator("[name=name]").fill("Dashboard test");
  await dialog.locator("[name=email]").fill("new-user@example.invalid");
  await dialog.locator("[name=password]").fill(password);
  await dialog.locator("[name=confirm]").fill(password + "x");
  await dialog.locator("[type=submit]").click();
  await dialog.locator("[role=alert]").waitFor();
  await dialog.locator("[name=confirm]").fill(password);
  await dialog.locator("[type=submit]").click();
  await page.waitForSelector(".completion-labels");
  assert.equal(await page.locator(".register").count(), 0);
  await page.reload();
  await page.waitForSelector(".completion-labels");
  await page.click("header button");
  await page.waitForSelector(".sign-in");
  await page.selectOption("#locale", "en");
}
