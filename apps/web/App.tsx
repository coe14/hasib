import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getDirection, locales, messages, translate, type Locale } from "@hasib/shared";
import { demoDashboard, getDashboard } from "./lib/api.js";
import { Badge, Button, Card, Eyebrow, Progress } from "./components/ui.js";

const localeNames: Record<Locale, string> = { en: "EN", am: "አማ", ar: "عربي" };

function App() {
  const [locale, setLocale] = useState<Locale>(() => (localStorage.getItem("hasib.locale") as Locale) || "en");
  const { data = demoDashboard, isFetching } = useQuery({ queryKey: ["dashboard"], queryFn: getDashboard });
  const t = (key: keyof typeof messages.en) => translate(locale, key);
  useEffect(() => { localStorage.setItem("hasib.locale", locale); document.documentElement.lang = locale; document.documentElement.dir = getDirection(locale); }, [locale]);
  const today = new Intl.DateTimeFormat(locale === "am" ? "am-ET" : locale, { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  const completionLabel = useMemo(() => `${data.progress.completedTasks} / ${data.progress.totalTasks}`, [data.progress]);

  return <div className="min-h-screen text-ink">
    <aside className="fixed inset-y-0 z-10 hidden w-24 flex-col items-center border-e border-forest/10 bg-forest py-7 text-ivory lg:flex">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold text-xl font-bold text-forest">ح</div>
      <div className="mt-5 text-center text-[10px] font-bold tracking-[.2em] text-gold">HASIB</div>
      <div className="mt-auto flex flex-col items-center gap-5 text-sage"><span className="h-2 w-2 rounded-full bg-gold" /><span className="h-2 w-2 rounded-full bg-sage/40" /><span className="h-2 w-2 rounded-full bg-sage/40" /></div>
    </aside>
    <main className="mx-auto max-w-7xl px-5 py-6 lg:ms-24 lg:px-10 lg:py-10">
      <header className="mb-10 flex flex-wrap items-start justify-between gap-5">
        <div><p className="mb-2 text-sm font-medium text-sage">{today} <span className="mx-2 text-gold">/</span> {t("today")}</p><h1 className="serif max-w-2xl text-4xl leading-tight text-forest md:text-6xl">{t("greeting")}</h1><p className="mt-4 max-w-xl text-sm leading-6 text-ink/60">{t("noJudgment")}</p></div>
        <div className="flex items-center gap-3"><label className="sr-only" htmlFor="locale">{t("language")}</label><select id="locale" value={locale} onChange={(event) => setLocale(event.target.value as Locale)} className="rounded-full border border-forest/15 bg-white/70 px-3 py-2 text-xs font-bold text-forest outline-none focus:ring-2 focus:ring-gold">{locales.map((item) => <option key={item} value={item}>{localeNames[item]}</option>)}</select><div className="flex h-10 w-10 items-center justify-center rounded-full bg-sage/20 font-bold text-forest">R</div></div>
      </header>
      <div className="grid gap-6 xl:grid-cols-[1.15fr_.85fr]">
        <Card className="paper-line overflow-hidden p-7 md:p-9"><div className="flex items-start justify-between gap-5"><div><Eyebrow>{t("intention")}</Eyebrow><h2 className="serif max-w-lg text-3xl leading-tight text-forest">{t("intentionText")}</h2></div><span className="text-3xl text-gold">↗</span></div><div className="mt-10 flex flex-wrap items-end justify-between gap-6"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-sage">{t("progress")}</p><p className="mt-1 text-4xl font-semibold text-forest">{data.progress.percentage}<span className="text-lg text-sage">%</span></p></div><div className="min-w-[220px] flex-1 md:max-w-sm"><div className="mb-2 flex justify-between text-xs text-ink/60"><span>{completionLabel} {t("openTasks").toLowerCase()}</span><span>{t("streakSafe")}</span></div><Progress value={data.progress.percentage} /></div></div></Card>
        <Card className="bg-forest p-7 text-ivory"><div className="flex items-start justify-between"><div><Eyebrow>{t("focus")}</Eyebrow><p className="serif text-3xl">{data.focusMinutes} <span className="text-base text-sage">{t("minutes")}</span></p></div><span className="rounded-full border border-gold/40 px-3 py-1 text-xs text-gold">25:00</span></div><div className="my-6 h-px bg-ivory/15"/><p className="max-w-xs text-sm leading-6 text-ivory/70">One protected block can be enough to change the shape of a day.</p><Button className="mt-6 bg-gold text-forest hover:bg-ivory">Begin a focus block</Button></Card>
      </div>
      <div className="mt-7 grid gap-6 lg:grid-cols-[1.35fr_.65fr]">
        <Card className="p-7"><div className="mb-6 flex items-end justify-between"><div><Eyebrow>{t("progress")}</Eyebrow><h2 className="serif text-3xl text-forest">Your goals, in motion</h2></div><Button className="bg-transparent px-0 text-forest underline decoration-gold underline-offset-4 hover:bg-transparent">{t("addGoal")}</Button></div><div className="space-y-6">{data.goals.map((goal) => <div key={goal.id}><div className="mb-2 flex justify-between gap-4"><div><p className="font-semibold text-forest">{goal.title}</p><p className="mt-1 text-xs text-ink/55">{goal.description}</p></div><span className="text-sm font-semibold text-sage">{goal.progress}%</span></div><Progress value={goal.progress} /></div>)}</div></Card>
        <Card className="p-7"><div className="flex items-start justify-between"><div><Eyebrow>{t("habits")}</Eyebrow><h2 className="serif text-3xl text-forest">Small, repeated care</h2></div><span className="text-2xl text-gold">✦</span></div><div className="mt-5 space-y-3">{data.habits.map((habit) => <div key={habit.name} className="flex items-center justify-between rounded-2xl bg-ivory px-3 py-3"><div className="flex items-center gap-3"><span className={`h-2.5 w-2.5 rounded-full ${habit.completedToday ? "bg-sage" : "border border-sage/50"}`} /><span className="text-sm font-medium">{habit.name}</span></div><span className="text-xs font-bold text-sage">{habit.streak}d</span></div>)}</div></Card>
      </div>
      <div className="mt-7 grid gap-6 md:grid-cols-3">
        <Card className="p-6"><Eyebrow>{t("rewards")}</Eyebrow><div className="flex items-end justify-between"><p className="serif text-4xl text-forest">{data.rewardsPoints}</p><Badge tone="gold">{t("points")}</Badge></div><p className="mt-4 text-xs leading-5 text-ink/55">Achievement history, not a measure of faith or worth.</p></Card>
        <Card className="p-6"><Eyebrow>{t("sadaqah")}</Eyebrow><p className="serif text-2xl text-forest">Quiet service, clear records.</p><div className="mt-4 flex flex-wrap gap-2">{data.recentSadaqah.map((item, index) => <Badge key={`${item.type}-${index}`} tone={item.status === "VERIFIED" ? "sage" : "gold"}>{item.type} · {item.status.replace("_", " ")}</Badge>)}</div></Card>
        <Card className="p-6"><Eyebrow>{t("tadhkirah")}</Eyebrow><p className="serif text-2xl text-forest">“Hope is a practice.”</p><p className="mt-3 text-sm leading-6 text-ink/60">Watch, read the Amharic translation, then leave one line for your own reflection.</p><Button className="mt-4 bg-sage hover:bg-forest">Open hope maker</Button></Card>
      </div>
      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-forest/10 pt-5 text-xs text-ink/45"><span>{t("tagline")}</span><span>{isFetching ? "Syncing gently…" : "Saved locally for this preview"}</span></footer>
    </main>
  </div>;
}
export default App;
