import assert from "node:assert/strict";

export async function checkPointer(page) {
  const mark = page.locator(".pointer-follower");
  const disabled = () => mark.evaluate(el => el.hidden && getComputedStyle(el).display === "none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.mouse.move(32, 40);
  await page.mouse.move(190, 110);
  await page.waitForFunction(() => {
    const el = document.querySelector(".pointer-follower");
    const rect = el.getBoundingClientRect();
    return rect.x === 190 && rect.y === 110;
  });
  assert.equal(await mark.getAttribute("aria-hidden"), "true");
  assert.equal(await mark.evaluate(el => getComputedStyle(el).pointerEvents), "none");

  const login = page.locator(".starter .login");
  await login.hover();
  assert.notEqual(await login.evaluate(el => getComputedStyle(el).cursor), "none");
  const waitForScale = value => page.waitForFunction(expected =>
    getComputedStyle(document.querySelector(".pointer-follower"), "::before").scale === expected, value);
  await waitForScale("1.35");
  await page.mouse.down();
  await waitForScale("0.9");
  await page.mouse.up();
  await page.waitForSelector(".sign-in[open]");
  await page.keyboard.press("Escape");

  await page.locator("#welcome").click({ clickCount: 3 });
  assert(await page.evaluate(() => !!window.getSelection()?.toString().trim()));
  await page.mouse.move(12, 12);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(() => document.querySelector(".pointer-follower").hidden);
  await page.mouse.move(140, 90);
  assert(await disabled());

  const touch = await page.context().browser().newPage({ hasTouch: true, reducedMotion: "no-preference" });
  try {
    await touch.goto(page.url());
    await touch.waitForSelector("#welcome");
    await touch.touchscreen.tap(15, 15);
    await touch.mouse.move(100, 150);
    assert(await touch.evaluate(() => matchMedia("(pointer: coarse)").matches &&
      getComputedStyle(document.querySelector(".pointer-follower")).display === "none"));
  } finally {
    await touch.close();
  }
}
