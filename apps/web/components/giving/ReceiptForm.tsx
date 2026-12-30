import { useId, useState } from "react";
import { donationTransitionSchema, type Locale } from "@hasib/shared";
import { copy } from "../../lib/copy.js";
import { safeReceipt } from "../../lib/receipt.js";

export function ReceiptForm({ locale, busy, submit }: {
  locale: Locale; busy: boolean; submit: (url: string) => void;
}) {
  const errorId = useId();
  const [invalid, setInvalid] = useState(false);
  return <form className="receipt-form" noValidate method="post" onSubmit={event => {
    event.preventDefault();
    const receiptUrl = String(new FormData(event.currentTarget).get("receipt")).trim();
    const valid = donationTransitionSchema.safeParse({ status: "RECEIPT_SUBMITTED", receiptUrl });
    if (!valid.success || !safeReceipt(receiptUrl)) return setInvalid(true);
    submit(receiptUrl);
  }}>
    <label>{copy(locale, "receipt")}
      <input name="receipt" type="url" dir="ltr" inputMode="url" required maxLength={2048}
        autoComplete="off" spellCheck={false} disabled={busy}
        aria-invalid={invalid} aria-describedby={invalid ? errorId : undefined} onChange={() => setInvalid(false)} />
    </label>
    {invalid && <p role="alert" id={errorId}>{copy(locale, "invalidReceipt")}</p>}
    <button type="submit" disabled={busy}>{copy(locale, "submit")}</button>
  </form>;
}
