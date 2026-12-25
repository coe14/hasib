import { useState } from "react";
import type { Locale } from "@hasib/shared";
import type { WebSession } from "../../lib/session.js";
import { copy } from "../../lib/copy.js";
import { Button, Empty } from "../ui.js";
import { Recipient, type RecipientType } from "./Recipient.js";
import { Record } from "./Record.js";
import { useLog } from "./useLog.js";
import "./giving.css";

export function Log({ locale, session, owner, refresh, expire }: {
  locale: Locale; session: WebSession; owner: string; refresh: () => Promise<unknown>; expire: () => void;
}) {
  const [category, setCategory] = useState<RecipientType | "">("");
  const { query, writing, uncertain, create, advance, reconcile } = useLog(session, owner, category, refresh, expire);
  const rows = query.data?.pages.flatMap(page => page.records) ?? [];
  const t = (key: Parameters<typeof copy>[1]) => copy(locale, key);
  const busy = writing || query.isFetching;
  const blocked = busy || uncertain || query.isError;
  return <section className="giving card" aria-labelledby="giving-title">
    <h2 id="giving-title">{t("history")}</h2>
    <p>{t("voluntary")}</p>
    <p>{t("reviewNote")}</p>
    <div className="row">
      <Recipient locale={locale} value={category} disabled={busy || uncertain} change={setCategory} />
      <div className="row">
        <Button className="link" disabled={busy} onClick={reconcile}>{t("refresh")}</Button>
        <Button className="draft" disabled={blocked || !category}
          onClick={() => category && create(category)}>{t("draft")}</Button>
      </div>
    </div>
    {busy && <p role="status">{t(writing ? "saving" : "sync")}</p>}
    {(query.isError || uncertain) && <p role="alert">{t(uncertain ? "logFailure" : "failed")}</p>}
    {query.isSuccess && !rows.length && <Empty locale={locale} />}
    <div className="record-list">
      {rows.map(item => <Record key={item.id} item={item} locale={locale} busy={blocked} advance={advance} />)}
    </div>
    {query.hasNextPage && <Button disabled={blocked} onClick={() => query.fetchNextPage()}>{t("older")}</Button>}
  </section>;
}
