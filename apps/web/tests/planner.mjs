import assert from "node:assert/strict";

export async function checkPlanner(page) {
  const planner = page.locator("#planner");
  const form = planner.locator("form");
  const rows = planner.locator(".timeline li");
  const submit = form.locator("[type=submit]");
  const title = form.locator("[name=title]");
  const day = planner.locator("[type=date]");
  const initial = await day.inputValue();
  await title.fill("Morning walk");
  await form.locator("[name=start]").fill("08:00");
  await form.locator("[name=end]").fill("09:00");
  await submit.click();
  await rows.first().waitFor();
  await title.fill("Collision");
  await form.locator("[name=start]").fill("08:10");
  await form.locator("[name=end]").fill("08:20");
  await submit.click();
  await planner.locator("[role=alert]").waitFor();
  assert.equal(await rows.count(), 1);
  await rows.locator("button").first().click();
  await title.fill("Quiet walk");
  await submit.click();
  await planner.locator(".day-picker button").nth(1).click();
  assert.notEqual(await day.inputValue(), initial);
  assert.equal(await rows.count(), 0);
  await planner.locator(".day-picker button").first().click();
  await page.reload();
  await rows.first().waitFor();
  assert.match(await rows.innerText(), /Quiet walk/);
  await rows.locator("button").last().click();
  assert.equal(await rows.count(), 0);
  await planner.locator(":scope > button").click();
  assert.equal(await rows.count(), 1);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}
