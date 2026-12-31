import { checkQuotes } from "./quotes.mjs";
import { checkPointer } from "./pointer.mjs";
import assert from "node:assert/strict";

export async function checkNavigation(page) {
  const board = await page.locator("#overview").count();
  const sections = ["dashboard", "reminders", "about"];
  const locale = await page.getAttribute("html", "lang");
  const expected = {
    en: ["Home", "Dashboard", "Reminder", "About"],
    am: ["መነሻ", "ዳሽቦርድ", "ማሳሰቢያ", "ስለ ሐሲብ"],
    ar: ["الرئيسية", "لوحة التحكم", "التذكير", "عن حسيب"]
  };
  assert.deepEqual(await page.locator("header nav a").allTextContents(), expected[locale]);
  if (board) {
    assert(await page.isVisible(".session-state"));
    sections.push("overview", "planner", "goals", "reflections", "sadaqah");
    assert.equal(await page.locator("#dashboard .dashboard-nav a").count(), 6);
    const link = page.locator("#dashboard .dashboard-nav .media-link");
    const card = page.locator("main .media-card");
    assert.equal(await link.getAttribute("target"), "_blank");
    assert.equal(await link.getAttribute("rel"), "noopener noreferrer");
    assert.notEqual(await link.evaluate(a => a.origin), new URL(page.url()).origin);
    for (const key of ["target", "rel", "href"]) assert.equal(await link.getAttribute(key), await card.getAttribute(key));
  }
  for (const section of sections) {
    if (section === "overview") {
      assert(await page.locator("#dashboard").isHidden());
      await page.locator('header nav a[href="#dashboard"]').press("Enter");
      await page.waitForSelector("#dashboard:focus");
      assert.equal(await page.locator("#about").count(), 0);
    }
    const target = page.locator("main #" + section);
    const nav = sections.indexOf(section) < 3 ? "header nav" : ".dashboard-nav";
    const jump = page.locator(nav + ' a[href="#' + section + '"]');
    await jump.focus();
    await page.keyboard.press("Enter");
    await target.waitFor({ state: "visible" });
    await target.evaluate(el => el.ownerDocument.activeElement === el).then(focused => assert(focused, section));
    assert.equal(new URL(page.url()).hash, "#" + section);
    const active = section === "about" || section === "reminders" ? section : "dashboard";
    await page.locator('header nav [aria-current="location"][href="#' + active + '"]').waitFor();
    assert.equal(await page.locator("header nav [aria-current]").count(), 1);
    assert(await target.evaluate(el => el.getBoundingClientRect().top < innerHeight && el.getBoundingClientRect().bottom > 0));
  }
  assert.equal(await page.locator("footer #about, footer select").count(), 0);
  const contacts = await page.locator("footer address a").evaluateAll(links => links.map(a => a.getAttribute("href")));
  assert.deepEqual(contacts, [
    "mailto:rehimayesuf49@gmail.com", "https://github.com/coe14",
    "https://www.linkedin.com/in/rehima-yesuf", "https://t.me/Dvp_272022"
  ]);
  assert.equal(await page.locator("address").count(), 1);
  assert.equal(await page.locator('footer address a[target="_blank"][rel="noopener noreferrer"]').count(), 3);
  await page.click("#privacy summary");
  assert(await page.isVisible("#privacy p"));
  await page.click("#privacy summary");
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function checkBrand(page, reduced) {
  const links = page.locator(".brand-link");
  assert.deepEqual(await links.evaluateAll(items => items.map(item => item.getAttribute("href"))),
    ["#home", "#home"]);
  for (const region of ["header", "footer"]) {
    assert.equal(await page.locator(region + " .brand-link").count(), 1);
  }
  assert.equal(await page.locator(".welcome-copy > h1:first-child").count(), 1);
  assert.equal(await page.locator('.starter img[src="/brand/hasib-logo-ar.png"]').count(), 0);
  for (const link of await links.all()) {
    assert(await link.getAttribute("aria-label"));
    const image = link.locator("img");
    assert.equal(await image.count(), 1);
    assert((await image.getAttribute("alt"))?.trim());
    await image.evaluate(el => el.decode());
    assert.equal(await image.getAttribute("src"), "/brand/hasib-logo-ar.png");
    const frame = await link.evaluate(node => {
      const style = getComputedStyle(node);
      return [style.overflow, style.borderRadius, style.borderTopWidth, style.transitionDuration.split(",")[0]];
    });
    assert.deepEqual(frame, ["hidden", "50%", "1px", reduced ? "0s" : "0.25s"]);
    assert.equal(await image.evaluate(node => getComputedStyle(node).objectFit), "cover");
    // Measure visible pixels against the inner circle, ignoring transparent PNG margins.
    const fill = await image.evaluate(img => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 256;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, 256, 256);
      const pixels = ctx.getImageData(0, 0, 256, 256).data;
      let radius = 0;
      for (let i = 0; i < 256 * 256; i++) {
        if (pixels[i * 4 + 3] < 16) continue;
        radius = Math.max(radius, Math.hypot(i % 256 - 127.5, Math.floor(i / 256) - 127.5));
      }
      return radius / 128 * img.getBoundingClientRect().width / img.parentElement.clientWidth;
    });
    assert(fill > 0.84 && fill < 0.96, "Artwork should fill the ring with room for the calligraphy");
    assert.equal(await link.locator("bdi").count(), 0);
    await link.hover();
    await link.evaluate(node => Promise.all(node.getAnimations().map(animation => animation.finished)));
    const lift = await link.evaluate(node => getComputedStyle(node).translate);
    assert.equal(lift, reduced ? "none" : "0px -2px");
    await page.mouse.down();
    try {
      await link.evaluate(node => Promise.all(node.getAnimations().map(animation => animation.finished)));
      assert.equal(await link.evaluate(node => getComputedStyle(node).scale), reduced ? "none" : "0.96");
    } finally {
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
  }
}

async function checkEntrance(page) {
  const elements = page.locator(".masthead, .welcome-copy > *, .thought");
  for (const reducedMotion of ["no-preference", "reduce"]) {
    await page.emulateMedia({ reducedMotion });
    await page.reload();
    await page.waitForSelector("#welcome");
    const styles = await elements.evaluateAll(nodes => nodes.map(node => {
      const css = getComputedStyle(node);
      return [css.animationName, css.animationDuration, css.animationTimingFunction,
        css.animationIterationCount, css.opacity, css.transform, css.animationDelay];
    }));
    assert.equal(styles.length, 6);
    await checkBrand(page, reducedMotion === "reduce");
    if (reducedMotion === "reduce") {
      for (const [name, , , , opacity, transform] of styles) {
        assert.deepEqual([name, opacity, transform], ["none", "1", "none"]);
      }
    } else {
      for (const row of styles) {
        assert.deepEqual(row.slice(0, 4), ["enter-page", "0.22s", "cubic-bezier(0.22, 1, 0.36, 1)", "1"]);
      }
      assert.deepEqual(styles.map(row => row[6]), ["0s", "0.04s", "0.04s", "0.09s", "0.14s", "0.19s"]);
    }
  }
}

async function checkPalette(page) {
  const white = "rgb(255, 255, 255)";
  const navy = "rgb(20, 33, 61)";
  const ice = "rgb(240, 244, 248)";
  const sand = "rgb(212, 178, 111)";
  assert.equal(await page.locator(".actions .login svg").evaluate(el => getComputedStyle(el).color), sand);
  for (const [selector, background, ink] of [
    ["html", white, navy],
    [".masthead .wrap", navy, white],
    [".primary [aria-current]", navy, white],
    [".starter", white, navy],
    [".actions .login", navy, white],
    [".thought", ice, navy]
  ]) {
    const colors = await page.locator(selector).evaluateAll(nodes => nodes.map(node => {
      const style = getComputedStyle(node);
      return [style.backgroundColor, style.color];
    }));
    assert(colors.length, selector);
    for (const pair of colors) assert.deepEqual(pair, [background, ink], selector);
  }
  for (const selector of ["#welcome", ".primary [aria-current]"]) {
    assert.equal(await page.locator(selector).evaluate(el => getComputedStyle(el, "::after").backgroundColor), sand);
  }
  for (const logo of await page.locator(".brand-link").all()) {
    assert.equal(await logo.evaluate(el => getComputedStyle(el).borderTopColor), sand);
  }
}

async function checkHeroBackground(page) {
  const hero = page.locator(".starter");
  const path = "/brand/tree-path.jpg";
  const image = await hero.evaluate(async node => {
    const css = getComputedStyle(node, "::before");
    const photo = new Image();
    photo.src = css.backgroundImage.match(/url\("([^"]+)"\)/)[1];
    await photo.decode();
    return [photo.src, css.backgroundSize, css.backgroundPosition, css.backgroundAttachment];
  });
  assert.equal(image[0], new URL(path, page.url()).href);
  const layers = await hero.evaluate(node => {
    const photo = getComputedStyle(node, "::before");
    const copy = node.querySelector(".welcome-copy");
    return {
      photoFilter: photo.filter,
      fade: photo.maskImage,
      scrim: getComputedStyle(copy, "::before").backgroundImage,
      copyFilter: getComputedStyle(copy).filter,
      heroFilter: getComputedStyle(node).filter
    };
  });
  assert.match(layers.photoFilter, /contrast\(1\.08\)/);
  assert.doesNotMatch(layers.photoFilter, /blur/);
  assert.match(layers.fade, /linear-gradient/);
  assert.match(layers.scrim, /radial-gradient/);
  assert.equal(layers.copyFilter, "none");
  assert.equal(layers.heroFilter, "none");
  for (const [index, expected] of ["cover", "50% 50%", "scroll"].entries()) {
    assert(image[index + 1].split(", ").every(layer => layer === expected));
  }

  const pattern = "**" + path;
  const block = route => route.abort();
  await page.route(pattern, block);
  try {
    const failed = page.waitForEvent("requestfailed", request => request.url() === image[0]);
    await page.reload();
    await failed;
    await page.waitForSelector("#welcome");
    assert.equal(await hero.evaluate(node => getComputedStyle(node).backgroundColor), "rgb(255, 255, 255)");
    assert(await page.locator(".starter .login").isVisible());
  } finally {
    await page.unroute(pattern, block);
  }
}

export async function checkEntry(page) {
  await checkQuotes(page);
  await checkPointer(page);
  await checkHeroBackground(page);
  await checkEntrance(page);
  for (const code of ["am", "ar", "en"]) {
    await page.selectOption("#locale", code);
    const dir = code === "ar" ? "rtl" : "ltr";
    await page.waitForSelector("html[lang=" + code + "][dir=" + dir + "]");
    await page.mouse.move(0, 0); // Measure the resting color after focus returns from the dialog.
    const quotes = page.locator("#welcome span");
    assert.equal(await quotes.count(), 5);
    const script = { en: /[a-z]/i, am: /\p{Script=Ethiopic}/u, ar: /\p{Script=Arabic}/u }[code];
    for (const text of await quotes.allTextContents()) assert.match(text, script);
    assert.equal(await page.locator(".starter .actions > *").count(), 1);
    await checkPalette(page);
    assert.deepEqual(await page.locator(".thought svg").evaluateAll(nodes =>
      nodes.map(node => getComputedStyle(node).strokeWidth)), ["1.75px", "1.75px"]);
    assert.equal(await page.locator('header svg[aria-hidden="true"][focusable="false"], .starter svg[aria-hidden="true"][focusable="false"]').count(), 4);
    assert.equal(await page.locator(".actions .login svg").evaluate(el => getComputedStyle(el).transform),
      dir === "rtl" ? "matrix(-1, 0, 0, 1, 0, 0)" : "none");
    for (const selector of [".actions .login", "#locale"]) {
      const control = page.locator(selector);
      const label = await control.getAttribute("aria-label") || await control.innerText();
      assert(label.trim());
    }
    const steps = page.locator(".growth-path li a");
    assert.equal(await page.locator(".process").count(), 0);
    assert.doesNotMatch(await page.locator("main").innerText(), /My Process|Research & Data/i);
    assert.deepEqual(await steps.locator("bdi").allTextContents(), ["01", "02", "03"]);
    for (const [index, id] of ["about", "planner", "reflections"].entries()) {
      const link = steps.nth(index);
      assert.equal(await link.getAttribute("href"), "#" + id);
      await link.focus();
      assert.equal(await link.evaluate(node => getComputedStyle(node).transform), "none");
      await link.press("Enter");
      await page.waitForSelector("#" + id + ":focus");
      await page.locator('header nav a[href="#home"]').press("Enter");
      await page.waitForSelector("#welcome");
    }
    await page.locator('footer a[href="#about"]').press("Enter");
    await page.waitForSelector("#about:focus");
    const about = page.locator("#about");
    assert.equal(await about.locator(".review-card .eyebrow").innerText().then(t => t.toLowerCase()),
      { en: "muhasabah", am: "ሙሐሰባ", ar: "المحاسبة" }[code]);
    assert.match(await about.innerText(), { en: /barakah/, am: /በረካ/, ar: /البركة/ }[code]);
    assert.match(await page.locator("footer .credit").innerText(),
      { en: /Rehima Yesuf/, am: /ረሒማ የሱፍ/, ar: /رحيمة يوسف/ }[code]);
    assert.equal(await page.locator("#welcome, .growth-path").count(), 0);
    for (const width of [320, 768, 1366]) {
      await page.setViewportSize({ width, height: 820 });
      assert.equal(await about.evaluate(el => getComputedStyle(el).direction), dir);
      assert(await about.locator(".review-prompt").isVisible());
      assert(await about.evaluate(el => el.scrollWidth <= el.clientWidth));
    }
    await page.click('header nav a[href="#home"]');
    await page.waitForSelector("#welcome");
    assert.equal(await page.locator(".starter .thought").count(), 2);
    const footer = page.locator("footer.editorial");
    assert.deepEqual(await footer.locator("nav a").evaluateAll(links => links.map(link => link.hash)),
      ["#home", "#dashboard", "#reminders", "#about"]);
    assert.equal(await footer.locator(".footer-brand h2").innerText(), "HASIB");
    assert.equal(await footer.locator(".register").evaluate(el => getComputedStyle(el).backgroundColor), "rgb(20, 33, 61)");
    assert.match(await footer.locator(".colophon span:last-child").innerText(), script);
    const homeOnly = async () => {
      await page.waitForSelector("#welcome");
      assert.equal(await page.locator("#about, .review-card, #dashboard, #preview-title, #reminders, #progress, #overview, #planner, #goals, #reflections, #sadaqah").count(), 0);
    };
    await homeOnly();
    await page.locator('header nav a[href="#dashboard"]').press("Enter");
    await page.waitForSelector("#dashboard:focus");
    assert.equal(await page.locator("#welcome").count(), 0);
    const cards = page.locator("#dashboard .preview-cards button");
    assert(await cards.evaluateAll(nodes => nodes.every(el =>
      getComputedStyle(el).backgroundColor === "rgb(240, 244, 248)" && getComputedStyle(el).color === "rgb(20, 33, 61)")));
    assert.equal(await cards.count(), 5);
    for (const [index, id] of ["overview", "planner", "goals", "reflections", "sadaqah"].entries()) {
      const card = cards.nth(index);
      await card.hover();
      assert.equal(await card.evaluate(el => getComputedStyle(el).transform), "none");
      assert.equal(await card.locator("svg").getAttribute("stroke-width"), "1.75");
      await card.press("Enter");
      await page.waitForSelector("#" + id + ":focus");
      assert.equal(await page.getAttribute("#" + id, "aria-label"), await page.innerText('.dashboard-nav a[href="#' + id + '"]'));
      assert.equal(new URL(page.url()).hash, "#" + id);
    }
    await page.click('header nav a[href="#home"]');
    await homeOnly();
    await page.locator('header nav a[href="#reminders"]').press("Enter");
    await page.waitForSelector("#dashboard #reminders:focus");
    assert.equal(await page.locator("#dashboard #progress").count(), 1);
    await page.click('header nav a[href="#home"]');
    await homeOnly();
    assert.equal(await page.locator(".register").getAttribute("aria-haspopup"), "dialog");
    for (const width of [1366, 961, 960, 959, 901, 900, 768, 375, 320]) {
      await page.setViewportSize({ width, height: 820 });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert(await footer.evaluate(el => el.scrollWidth <= el.clientWidth));
      if (width === 1366) {
        const [brand, address] = await footer.locator(".footer-brand, address").evaluateAll(nodes =>
          nodes.map(node => node.getBoundingClientRect().toJSON()));
        assert(dir === "rtl" ? brand.left > address.right : brand.right < address.left);
      }
      await page.waitForFunction(() => {
        const hero = document.querySelector(".starter").getBoundingClientRect();
        const pill = document.querySelector(".masthead .wrap").getBoundingClientRect();
        const heading = document.querySelector("#welcome").getBoundingClientRect();
        return Math.abs(hero.top + scrollY) < 1 && Math.abs(hero.left) < 1 &&
          Math.abs(hero.right - document.documentElement.clientWidth) < 1 &&
          pill.top >= hero.top && heading.top > pill.bottom;
      });
      const row = page.locator(".growth-path ol");
      const connector = () => row.evaluate(list => getComputedStyle(list, "::before").borderTop);
      assert.doesNotMatch(await connector(), /dashed/);
      if ([320, 900, 901, 1366].includes(width)) {
        await page.mouse.move(0, 0);
        await page.emulateMedia({ reducedMotion: "no-preference" });
        const cards = await steps.evaluateAll(nodes => nodes.map(node => {
          node.getBoundingClientRect();
          for (const animation of node.getAnimations()) animation.finish();
          const matrix = new DOMMatrix(getComputedStyle(node).transform);
          const { left, right } = node.getBoundingClientRect();
          return { left, right, offset: matrix.f, angle: Math.round(Math.atan2(matrix.b, matrix.a) * 1800 / Math.PI) / 10 };
        }));
        assert(cards.every(card => card.left >= 0 && card.right <= width));
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (width > 900) {
          assert.equal(await connector(), "3px dashed rgb(212, 178, 111)");
          assert.deepEqual(cards.map(card => card.angle), [-1.5, 0, 1.5]);
          const drop = cards[1].offset;
          assert(drop >= 12 && drop <= 18);
          assert.deepEqual(cards.map(card => card.offset), [-drop, drop, -drop]);
          const [first, middle, last] = dir === "rtl" ? cards.reverse() : cards;
          assert(first.right < middle.left && middle.right < last.left);
        } else {
          assert.doesNotMatch(await connector(), /dashed/);
          assert(cards.every(card => !card.angle && !card.offset));
        }
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.waitForFunction(() => document.querySelectorAll(".quote-controls button").length === 5);
      }
      const path = await steps.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
      for (let i = 1; i < path.length; i++) {
        const previous = path[i - 1];
        if (width <= 900) {
          assert.equal(path[i].left, previous.left);
          assert(path[i].top > previous.bottom);
        } else {
          assert.equal(path[i].top, previous.top);
          assert.equal(path[i].bottom, previous.bottom);
          assert(dir === "rtl" ? path[i].right < previous.left : path[i].left > previous.right);
        }
      }
      for (const button of await page.locator(".quote-controls button").all()) {
        await button.evaluate(el => el.click());
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      const [hero, first, last] = await page.locator(".welcome-copy, .thought").evaluateAll(
        items => items.map(item => item.getBoundingClientRect().toJSON()));
      assert(Math.abs(hero.x + hero.width / 2 - width / 2) < 2);
      assert(first.top >= hero.bottom && last.top >= hero.bottom);
      assert.equal(first.top, last.top);
      assert(dir === "rtl" ? first.left > last.left : first.left < last.left);
      assert.equal(await page.locator("header nav").evaluate(el => getComputedStyle(el).direction), dir);
    }
    await page.locator('header nav a[href="#about"]').press("Enter");
    await page.waitForSelector("#about:focus");
    await page.goBack();
    await homeOnly();
    assert.equal(await page.locator("[name=email], [name=password]").count(), 0);
    await page.click(".starter .actions .login");
    const dialog = page.locator("dialog.sign-in[open]");
    assert.equal(await dialog.evaluate(el => getComputedStyle(el).direction), dir);
    assert(await page.locator("[name=email]").evaluate(el => el === document.activeElement));
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    assert(await page.locator(".login").evaluate(el => el === document.activeElement));
  }
  assert.equal(await page.innerText(".credit"), "Developed by Rehima Yesuf \u00b7 Focused contributions are welcome.");
  assert.equal(await page.innerText(".colophon span:first-child"), "© 2026 HASIB");
  assert.equal(await page.innerText(".colophon span:last-child"), "Trust Allah. Strive. Reflect. Improve.");
  await page.locator("header nav a[href='#home']").press("Enter");
  await page.locator('header nav a[href="#dashboard"]').press("Enter");
  await page.waitForSelector("#dashboard:focus");
  await page.goBack();
  await page.waitForSelector("#welcome");
  await page.goForward();
  await page.waitForSelector("#dashboard:focus");
  await page.locator(".brand-header").press("Enter");
  await page.waitForSelector("#welcome");
  await page.click('header nav a[href="#dashboard"]');
  await page.waitForSelector(".completion-labels");
  await checkNavigation(page);
  assert.equal(await page.locator(".add-item,textarea").count(), 0);
  await page.locator(".privacy-note a").click();
  assert(await page.isVisible("#privacy p"));
  await page.click("#privacy summary");
  for (const code of ["en", "am", "ar"]) {
    await page.selectOption("#locale", code);
    await page.waitForSelector("html[lang=" + code + "]");
    await checkNavigation(page);
    assert.equal(await page.locator(".task-row").count(), 2);
    assert.equal(await page.locator(".task-row button, .quick-undo, .giving").count(), 0);
    for (const width of [320, 375, 768, 1280, 1366]) {
      await page.setViewportSize({ width, height: 820 });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), code + width);
      for (const selector of ["header nav", ".dashboard-nav"]) {
        const [first, second] = await page.locator(selector + " a").evaluateAll(links =>
          links.slice(0, 2).map(link => link.getBoundingClientRect().x));
        assert(code === "ar" ? first > second : first < second, selector + code + width);
      }
    }
  }
  await page.selectOption("#locale", "en");
  await page.click("header button");
  await page.click(".sign-in .link");
  await page.waitForSelector(".completion-labels");
  await page.click('header nav a[href="#home"]');
  await page.waitForSelector(".login");
}
