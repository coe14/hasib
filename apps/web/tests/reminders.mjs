import assert from "node:assert/strict";

export async function checkReminders(page) {
  const area = page.locator(".reminders");
  await area.locator("summary").click();
  await area.locator("[name=topic]").selectOption("focus");
  await area.locator("[name=delay]").selectOption("5");
  await area.locator("[type=submit]").click();
  const deadline = await area.locator("time").getAttribute("datetime");
  await page.reload();
  assert.equal(await area.locator("time").getAttribute("datetime"), deadline);
  await page.evaluate(() => {
    const key = Object.keys(sessionStorage).find(k => k.startsWith("hasib.reminder."));
    const value = JSON.parse(sessionStorage.getItem(key));
    sessionStorage.setItem(key, JSON.stringify({ ...value, due: Date.now() - 1000 }));
  });
  await page.reload();
  await area.locator("button").first().click();
  await area.locator("time").waitFor();
  await area.locator("button").click();
  await area.locator("summary").waitFor();
  assert(await page.evaluate(() => !Object.keys(sessionStorage).some(k => k.startsWith("hasib.reminder."))));
}
