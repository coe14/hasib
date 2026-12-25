import { donationTypeSchema, type DonationDto, type Locale } from "@hasib/shared";
import { copy } from "../../lib/copy.js";

export type RecipientType = DonationDto["type"];

export function Recipient({ locale, value, disabled, change }: {
  locale: Locale; value: RecipientType | ""; disabled: boolean; change: (type: RecipientType | "") => void;
}) {
  return <label>{copy(locale, "category")}
    <select name="recipient" value={value} disabled={disabled}
      onChange={event => change(donationTypeSchema.safeParse(event.target.value).data ?? "")}>
      <option value="">{copy(locale, "all")}</option>
      {donationTypeSchema.options.map(type => <option key={type} value={type}>{copy(locale, type)}</option>)}
    </select>
  </label>;
}
