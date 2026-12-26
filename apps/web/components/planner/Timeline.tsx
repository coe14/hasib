import type { Locale } from "@hasib/shared";
import type { Block } from "../../lib/blocks.js";
import { copy } from "../../lib/copy.js";
import { Button } from "../ui.js";

export function Timeline({ locale, blocks, edit, remove }: {
  locale: Locale; blocks: Block[]; edit: (item: Block) => void; remove: (item: Block) => void;
}) {
  if (!blocks.length) return <p className="empty">{copy(locale, "emptyPlan")}</p>;
  return <ol className="timeline">
    {blocks.map(item => <li className="row" key={item.id}>
      <bdi dir="ltr"><time>{item.start}</time> – <time>{item.end}</time></bdi>
      <strong><bdi>{item.title}</bdi></strong>
      <Button className="link" aria-label={copy(locale, "edit") + " " + item.title}
        onClick={() => edit(item)}>{copy(locale, "edit")}</Button>
      <Button className="link" aria-label={copy(locale, "remove") + " " + item.title}
        onClick={() => remove(item)}>{copy(locale, "remove")}</Button>
    </li>)}
  </ol>;
}
