import "./planner.css";
import { useState } from "react";
import type { Locale } from "@hasib/shared";
import type { Block } from "../../lib/blocks.js";
import { copy } from "../../lib/copy.js";
import { localDay } from "../../lib/day.js";
import { planKey } from "../../lib/planStore.js";
import type { WebSession } from "../../lib/session.js";
import { RequestError, Button, Card, Eyebrow } from "../ui.js";
import { DayPicker } from "./DayPicker.js";
import { Timeline } from "./Timeline.js";
import { BlockForm } from "./BlockForm.js";
import { usePlan } from "./usePlan.js";

type Props = { locale: Locale; owner: string; session: WebSession | null; expire: () => void };

function Schedule({ locale, owner, session, expire, day, change }: Props & {
  day: string; change: (value: string) => void;
}) {
  const plan = usePlan(planKey(owner, day), day, session, expire);
  const [editing, setEditing] = useState<Block>();
  function edit(item?: Block) {
    setEditing(item);
    plan.clearError();
  }
  return <Card id="planner" className="planner" tabIndex={-1} aria-label={copy(locale, "planner")}>
    <fieldset disabled={plan.saving} aria-busy={plan.saving || plan.loading}>
      <div className="row">
        <div><Eyebrow>{copy(locale, "planner")}</Eyebrow><h2>{copy(locale, "timeBlocks")}</h2></div>
        <DayPicker day={day} change={change} locale={locale} />
      </div>
      <p className="hint">{copy(locale, session ? "accountPlan" : "localPlan")}</p>
      {plan.failure ? <RequestError error={plan.failure} locale={locale} retry={() => {
        edit();
        plan.reload();
      }} /> : plan.loading ? <p role="status">{copy(locale, "sync")}</p> : <>
        <BlockForm error={plan.error} clearError={plan.clearError} key={editing?.id ?? "new"} item={editing} locale={locale} save={plan.save} cancel={() => edit()} />
        {plan.error && <p id="block-error" role="alert">{copy(locale, plan.error)}</p>}
        {plan.warning && <p role="alert">{copy(locale, "failedPlan")}</p>}
        <Timeline blocks={plan.blocks} locale={locale} edit={edit} remove={item => {
          if (editing?.id === item.id) edit();
          plan.remove(item);
        }} />
        {plan.removed && <Button onClick={() => plan.removed && plan.save(plan.removed)}>
          {copy(locale, "restore")} · <bdi>{plan.removed.title}</bdi>
        </Button>}
      </>}
    </fieldset>
  </Card>;
}

export function Planner(props: Props) {
  const [day, change] = useState(() => localDay());
  return <Schedule key={planKey(props.owner, day)} {...props} day={day} change={change} />;
}
