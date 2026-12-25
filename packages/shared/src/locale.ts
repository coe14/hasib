export const locales = ["en", "am", "ar"] as const;
export type Locale = typeof locales[number];

export function resolveLocale(code: string): Locale {
  return locales.find(locale => locale === code) ?? "en";
}

export const getDirection = (locale: string) => locale === "ar" ? "rtl" : "ltr";

export function label(messages: Record<Locale, Record<string, string>>, code: string, key: string): string {
  const selected = messages[resolveLocale(code)];
  if (Object.prototype.hasOwnProperty.call(selected, key) && selected[key]) return selected[key];
  return Object.prototype.hasOwnProperty.call(messages.en, key) ? messages.en[key] : key;
}
