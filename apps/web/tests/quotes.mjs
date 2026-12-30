import assert from "node:assert/strict";

export async function checkQuotes(page) {
  const tab = await page.context().browser().newPage();
  try {
    tab.setDefaultTimeout(6000);
    await tab.emulateMedia({ reducedMotion: "no-preference" });
    await tab.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
    await tab.clock.pauseAt(new Date("2026-01-01T12:00:01Z"));
    await tab.goto(page.url());
    await tab.waitForSelector("#welcome", { state: "attached" });
    const buttons = tab.locator(".quote-controls [aria-controls]");
    const current = () => buttons.evaluateAll(items => items.findIndex(el => el.hasAttribute("aria-current")));
    assert.equal(await buttons.count(), 5);
    await tab.clock.fastForward(4999);
    assert.equal(await current(), 0);
    for (const next of [1, 2, 3, 4, 0]) {
      await tab.clock.fastForward(next === 1 ? 1 : 5000);
      assert.equal(await current(), next);
    }
    await tab.locator("#welcome").hover();
    await tab.clock.fastForward(6000);
    assert.equal(await current(), 0);
    await buttons.nth(2).focus();
    await tab.mouse.move(0, 0);
    await tab.clock.fastForward(6000);
    assert.equal(await current(), 0);
    await tab.keyboard.press("Enter");
    await tab.locator("#locale").focus();
    await tab.clock.fastForward(6000);
    assert.equal(await current(), 2);
    await tab.locator(".quote-toggle").press("Enter");
    await tab.locator("#locale").focus();
    await tab.clock.fastForward(5000);
    assert.equal(await current(), 3);
    await tab.emulateMedia({ reducedMotion: "reduce" });
    await tab.locator(".quote-toggle").waitFor({ state: "detached" });
    await tab.clock.fastForward(6000);
    assert.equal(await current(), 3);
    assert.equal(await tab.locator("#welcome span").first().evaluate(el => getComputedStyle(el).transitionDuration), "0s");
  } finally {
    await tab.close();
  }
}
