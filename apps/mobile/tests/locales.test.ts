import { expect, it } from "vitest";
import { getDirection, label, locales, messages, resolveLocale, translate } from "@hasib/shared";

it("maintains complete translated labels with safe locale and key fallbacks", () => {
  for (const locale of locales) {
    expect(Object.keys(messages[locale]).sort()).toEqual(Object.keys(messages.en).sort());
    expect(Object.values(messages[locale]).every(value => value.trim())).toBe(true);
    expect(getDirection(locale)).toBe(locale === "ar" ? "rtl" : "ltr");
    expect(translate(locale, "missing")).toBe("missing");
  }
  expect(resolveLocale("unsupported")).toBe("en");
  expect(label({ en: { test: "fallback" }, am: {}, ar: {} }, "ar", "test")).toBe("fallback");
});
