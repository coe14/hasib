import "./planner.css";
import { useState } from "react";
import type { Locale } from "@hasib/shared";
import type { Block } from "../../lib/blocks.js";
import { copy } from "../../lib/copy.js";
import { localDay } from "../../lib/day.js";
import { planKey } from "../../lib/planStore.js";
import { Button, Card, Eyebrow } from "../ui.js";
import { DayPicker } from "./DayPicker.js";
import { Timeline } from "./Timeline.js";
import { BlockForm } from "./BlockForm.js";
import { usePlan } from "./usePlan.js";

function Schedule({ locale, storageKey }: { locale: Locale; storageKey: string }) {
  const plan = usePlan(storageKey);
  const [editing, setEditing] = useState<Block>();
  function edit(item?: Block) {
    setEditing(item);
    plan.clearError();
  }
  return <>
    <BlockForm key={editing?.id ?? "new"} item={editing} locale={locale} save={plan.save} cancel={() => edit()} />
    {plan.error && <p role="alert">{copy(locale, plan.error)}</p>}
    {plan.warning && <p role="alert">{copy(locale, "failedPlan")}</p>}
    <Timeline blocks={plan.blocks} locale={locale} edit={edit} remove={item => {
      if (editing?.id === item.id) edit();
      plan.remove(item);
    }} />
    {plan.removed && <Button onClick={() => plan.removed && plan.save(plan.removed)}>
      {copy(locale, "restore")} · <bdi>{plan.removed.title}</bdi>
    </Button>}
  </>;
}

export function Planner({ locale, owner }: { locale: Locale; owner: string }) {
  const [day, change] = useState(() => localDay());
  const key = planKey(owner, day);
  return <Card id="planner" className="planner" tabIndex={-1}>
    <div className="row">
      <div><Eyebrow>{copy(locale, "planner")}</Eyebrow><h2>{copy(locale, "schedule")}</h2></div>
      <DayPicker day={day} change={change} locale={locale} />
    </div>
    <p className="hint">{copy(locale, "localPlan")}</p>
    <Schedule key={key} storageKey={key} locale={locale} />
  </Card>;
}
