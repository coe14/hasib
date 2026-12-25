import { label, messages, type Locale } from "@hasib/shared";
import { en } from "@hasib/shared/web/en";
import { am } from "@hasib/shared/web/am";
import { ar } from "@hasib/shared/web/ar";

const catalog = {
  en: { ...messages.en, ...en },
  am: { ...messages.am, ...am },
  ar: { ...messages.ar, ...ar }
};
export type WebKey = keyof typeof catalog.en;
export const copy = (locale: Locale, key: WebKey) => label(catalog, locale, key);
