import { donationTypeSchema, type Locale } from "@hasib/shared";
import { copy } from "../lib/copy.js";
import { Card, Eyebrow, Badge } from "./ui.js";

export function GivingPreview({ locale }: { locale: Locale }) {
  return <Card>
    <Eyebrow>{copy(locale, "sadaqah")}</Eyebrow>
    <h2>{copy(locale, "service")}</h2>
    <p className="hint">{copy(locale, "voluntary")}</p>
    <div className="badges">
      {donationTypeSchema.options.map(type =>
        <Badge key={type} tone="sage">{copy(locale, type)}</Badge>)}
    </div>
    <p className="hint">{copy(locale, "reviewNote")}</p>
  </Card>;
}
