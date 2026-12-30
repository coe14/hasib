import { board as arBoard } from "@hasib/shared/web/board.ar";
import { board as amBoard } from "@hasib/shared/web/board.am";
import { board as enBoard } from "@hasib/shared/web/board.en";
import { label, messages, type Locale } from "@hasib/shared";
import { en } from "@hasib/shared/web/en";
import { am } from "@hasib/shared/web/am";
import { ar } from "@hasib/shared/web/ar";

const catalog = {
  en: { ...messages.en, ...en, ...enBoard },
  am: { ...messages.am, ...am, ...amBoard },
  ar: { ...messages.ar, ...ar, ...arBoard }
};
export type WebKey = keyof typeof catalog.en;
export const copy = (locale: Locale, key: WebKey) => label(catalog, locale, key);
