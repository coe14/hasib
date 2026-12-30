import assert from "node:assert/strict";

export async function checkGiving(page, lang) {
  const category = { en: "MOSQUE", am: "CHARITY", ar: "FAMILY" }[lang];
  const log = page.locator(".giving");
  const select = log.locator("select");
  await select.selectOption(category);
  await log.locator(".draft").click();
  await log.locator('[data-status="DRAFT"] button').click();
  const form = log.locator(".receipt-form");
  await form.locator("input").fill("http://example.invalid/proof");
  await form.locator("button").click();
  const alert = form.locator("[role=alert]");
  await alert.waitFor();
  assert.equal(await form.locator("input").getAttribute("aria-describedby"), await alert.getAttribute("id"));
  const url = "https://example.invalid/proof/" + category;
  await form.locator("input").fill(url);
  await form.locator("button").click();
  await log.locator('[data-status="RECEIPT_SUBMITTED"]').waitFor();
  await page.reload();
  await select.selectOption(category);
  await log.locator(".receipts summary").first().click();
  await log.locator('a[href="' + url + '"]').waitFor();
  assert.equal(await log.locator("article").count(), 1);
  assert.equal(await log.locator("article button").count(), 0);
  assert.equal(await log.locator("article a").getAttribute("rel"), "noopener noreferrer");
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  console.log("Passed receipt log", category, lang);
}
