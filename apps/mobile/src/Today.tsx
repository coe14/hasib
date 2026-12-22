import { useEffect, useState } from "react";
import { View } from "react-native";
import type { DashboardDto } from "@hasib/shared";
import { Action, Card, Copy, forest, gold, paper, styles, useLabels } from "./ui";

const duration = 25 * 60;
export function Today({ data }: { data?: DashboardDto }) {
  const t = useLabels();
  const [remaining, setRemaining] = useState(duration);
  const [end, setEnd] = useState<number>();
  useEffect(() => {
    if (!end) return;
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) setEnd(undefined);
    };
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [end]);
  return <>
    <View style={[styles.card, { backgroundColor: forest, borderColor: forest }]}>
      <Copy color={gold} bold size={14}>{t("intention")}</Copy>
      <Copy size={27} color={paper}>{t("intentionText")}</Copy>
      {data && <>
        <Copy color={gold} bold size={34}>{data.progress.percentage}%</Copy>
        <View style={{ height: 6, backgroundColor: "#3B5147", borderRadius: 4 }}>
          <View style={{ width: `${data.progress.percentage}%`, height: 6, borderRadius: 4, backgroundColor: gold }} />
        </View>
        <Copy color={paper}>{t("openTasks")} · {data.progress.completedTasks} / {data.progress.totalTasks}</Copy>
      </>}
      <Copy color="#CBD9CD" size={14}>{t("noJudgment")}</Copy>
    </View>
    {data && <Card title="habits">
      {data.habits.length === 0 && <Copy>{t("empty")}</Copy>}
      {data.habits.map((habit, i) => <Copy key={i}>{habit.completedToday ? "✓ " : "○ "}{habit.name} · {habit.streak} {t("days")}</Copy>)}
    </Card>}
    <Card title="focus">
      {data && <Copy>{data.focusMinutes} {t("minutes")}</Copy>}
      <Copy size={36} center bold>{String(Math.floor(remaining / 60)).padStart(2, "0")}:{String(remaining % 60).padStart(2, "0")}</Copy>
      <Copy center size={14}>{t("localTimer")}</Copy>
      {!!remaining && <Action label={end ? "pause" : remaining === duration ? "begin" : "resume"}
        onPress={() => setEnd(end ? undefined : Date.now() + remaining * 1000)} />}
      <Action subtle label="reset" onPress={() => { setEnd(undefined); setRemaining(duration); }} />
    </Card>
    {data && <Card title="rewards"><Copy bold size={24}>{data.rewardsPoints} {t("points")}</Copy></Card>}
    <Card title="tadhkirah"><Copy size={21}>{t("prompt")}</Copy></Card>
  </>;
}
