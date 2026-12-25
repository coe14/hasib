import type { DonationRecord, Locale } from "@hasib/shared";
import { copy } from "../../lib/copy.js";
import { Button, Badge } from "../ui.js";
import { ReceiptForm } from "./ReceiptForm.js";
import { ReceiptHistory } from "./ReceiptHistory.js";

export function Record({ item, locale, busy, advance }: {
  item: DonationRecord; locale: Locale; busy: boolean;
  advance: (id: string, receipt?: string) => void;
}) {
  return <article className="giving-record" data-status={item.status}>
    <div className="row">
      <h3>{copy(locale, item.type)}</h3>
      <Badge tone={item.status === "VERIFIED" ? "sage" : "gold"}>{copy(locale, item.status)}</Badge>
    </div>
    <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString(locale)}</time>
    <ReceiptHistory receipts={item.receipts} locale={locale} />
    {item.status === "DRAFT" &&
      <Button disabled={busy} onClick={() => advance(item.id)}>{copy(locale, "pledge")}</Button>}
    {item.status === "PLEDGED" &&
      <ReceiptForm locale={locale} busy={busy} submit={url => advance(item.id, url)} />}
  </article>;
}
