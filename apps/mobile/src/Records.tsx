import { useState } from "react";
import { View } from "react-native";
import { donationTypeSchema, type DashboardDto, type DonationDto, type GoalDetailDto } from "@hasib/shared";
import type { Client } from "./api";
import { Action, Card, Choice, Copy, Field, styles, useLabels } from "./ui";

type Props = { api: Client; save: (operation: () => Promise<void>) => void };

export function Goals({ api, save, goals }: Props & { goals: GoalDetailDto[] }) {
  const t = useLabels();
  const [title, setTitle] = useState("");
  return <>
    <Card title="addGoal">
      <Field label="goalTitle" value={title} onChangeText={setTitle} maxLength={120} />
      <Action label="addGoal" onPress={() => save(async () => {
        await api.addGoal(title);
        setTitle("");
      })} />
    </Card>
    {goals.length === 0 && <Copy>{t("empty")}</Copy>}
    {goals.map(goal => <Card key={goal.id} title="goals">
      <Copy bold size={21}>{goal.title}</Copy>
      {goal.milestones.map(m => <View key={m.id} style={styles.stack}>
        <Copy bold>{m.title}</Copy>
        {m.tasks.map(task => <View key={task.id} style={styles.row}>
          <View style={{ flex: 1 }}><Copy>{task.title}</Copy></View>
          {task.status === "TODO" || task.status === "IN_PROGRESS"
            ? <Action label="complete" onPress={() => save(async () => { await api.complete(task.id); })} />
            : <Copy color="#496659">{t(task.status)}</Copy>}
        </View>)}
      </View>)}
    </Card>)}
  </>;
}

export function Giving({ api, save, records }: Props & { records: DashboardDto["recentSadaqah"] }) {
  const t = useLabels();
  const [type, setType] = useState<DonationDto["type"]>(donationTypeSchema.options[0]);
  const [draft, setDraft] = useState<DonationDto>();
  const [link, setLink] = useState("");
  function advance(change: Parameters<Client["transition"]>[1]) {
    if (!draft) return;
    const id = draft.id;
    save(async () => {
      const updated = await api.transition(id, change);
      setDraft(updated.status === "PLEDGED" ? updated : undefined);
      setLink("");
    });
  }
  return <>
    <Card title="service">
      <Copy>{t("voluntary")}</Copy>
      {!draft ? <>
        <Choice items={donationTypeSchema.options} value={type} select={setType} label={t} />
        <Action label="draft" onPress={() => save(async () => setDraft(await api.draft(type)))} />
      </> : <>
        <Copy bold>{t(draft.type)} · {t(draft.status)}</Copy>
        {draft.status === "DRAFT"
          ? <Action label="pledge" onPress={() => advance({ status: "PLEDGED" })} />
          : <>
            <Field label="receipt" value={link} onChangeText={setLink} keyboardType="url"
              autoCorrect={false} autoCapitalize="none" maxLength={2048} />
            <Action label="submit" onPress={() => advance({ status: "RECEIPT_SUBMITTED", receiptUrl: link.trim() })} />
          </>}
        <Action label="cancel" subtle onPress={() => advance({ status: "CANCELLED" })} />
      </>}
    </Card>
    <Card title="records">
      {!records.length && <Copy>{t("empty")}</Copy>}
      {records.map(item => <Copy key={item.createdAt + item.type}>{t(item.type)} · {t(item.status)}</Copy>)}
    </Card>
  </>;
}
