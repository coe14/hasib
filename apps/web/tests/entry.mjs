import assert from "node:assert/strict";

export async function checkEntry(page) {
  await page.setViewportSize({ width: 375, height: 820 });
  for (const code of ["am", "ar", "en"]) {
    await page.click("footer button[lang=" + code + "]");
    const dir = code === "ar" ? "rtl" : "ltr";
    await page.waitForSelector("html[lang=" + code + "][dir=" + dir + "]");
    assert.equal(await page.inputValue("#locale"), code);
    assert.equal(await page.locator(".starter .actions > *").count(), 2);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.click(".starter a");
    assert(await page.locator("[name=email]").evaluate(el => el === document.activeElement));
    for (const section of ["about", "privacy"]) {
      await page.click('footer a[href="#' + section + '"]');
      assert.equal(new URL(page.url()).hash, "#" + section);
    }
  }
  assert.equal(await page.locator(".media-link a").getAttribute("rel"), "noopener noreferrer");
  await page.click(".starter .preview");
  await page.waitForSelector(".completion-labels");
  assert.equal(await page.locator(".add-item,textarea").count(), 0);
  await page.click("header button");
  await page.waitForSelector("[name=email]");
}
