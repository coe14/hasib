import type { Locale } from "@hasib/shared";
import type { Block } from "../../lib/blocks.js";
import { copy } from "../../lib/copy.js";
import { Button } from "../ui.js";

export function BlockForm({ item, locale, save, cancel }: {
  item?: Block; locale: Locale; save: (block: Block) => Promise<boolean>; cancel: () => void;
}) {
  return <form className="block-form" onSubmit={async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (await save({
      id: item?.id ?? crypto.randomUUID(), title: String(data.get("title")),
      start: String(data.get("start")), end: String(data.get("end"))
    })) {
      form.reset();
      cancel();
    }
  }}>
    <label>{copy(locale, "block")}
      <input dir="auto" name="title" required maxLength={120} autoFocus={!!item} defaultValue={item?.title} />
    </label>
    <label>{copy(locale, "from")}<input type="time" name="start" required defaultValue={item?.start} /></label>
    <label>{copy(locale, "until")}<input type="time" name="end" required defaultValue={item?.end} /></label>
    <Button type="submit">{copy(locale, item ? "save" : "addBlock")}</Button>
    {item && <Button className="link" onClick={cancel}>{copy(locale, "cancel")}</Button>}
  </form>;
}
