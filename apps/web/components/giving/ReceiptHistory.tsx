import type { DonationRecord, Locale } from "@hasib/shared";
import { copy } from "../../lib/copy.js";
import { safeReceipt } from "../../lib/receipt.js";

export function ReceiptHistory({ receipts, locale }: { receipts: DonationRecord["receipts"]; locale: Locale }) {
  if (!receipts.length) return null;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  return <details className="receipts">
    <summary>{copy(locale, "proof")} ({receipts.length.toLocaleString(locale)})</summary>
    <ol>{receipts.map(receipt => {
      const link = safeReceipt(receipt.receiptUrl);
      return <li key={receipt.id}>
        <time dateTime={receipt.createdAt}>{date.format(new Date(receipt.createdAt))}</time>
        {link ? <a target="_blank" rel="noopener noreferrer" href={link.href}>
          {copy(locale, "openReceipt")} · <bdi>{link.hostname}</bdi>
        </a> : <span>{copy(locale, "invalidReceipt")}</span>}
      </li>;
    })}</ol>
  </details>;
}
