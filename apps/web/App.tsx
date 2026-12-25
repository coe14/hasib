import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getDirection, locales, messages, translate, type Locale } from "@hasib/shared";
import { demoDashboard, getDashboard } from "./lib/api.js";
import { Badge, Button, Card, Eyebrow, Progress } from "./components/ui.js";

const localeNames: Record<Locale, string> = { en: "EN", am: "አማ", ar: "عربي" };

function App() {
  const [locale, setLocale] = useState<Locale>(() => locales.find(item => item === localStorage.getItem("hasib.locale")) ?? "en");
  const token = sessionStorage.getItem("hasib.accessToken") || undefined;
  const dashboard = useQuery({
    queryKey: ["dashboard", Boolean(token)],
    queryFn: () => getDashboard(token),
    enabled: Boolean(token),
    retry: false
  });
  const data = token ? dashboard.data : demoDashboard;
  const t = (key: keyof typeof messages.en) => translate(locale, key);
  useEffect(() => { localStorage.setItem("hasib.locale", locale); document.documentElement.lang = locale; document.documentElement.dir = getDirection(locale); }, [locale]);
  const today = new Intl.DateTimeFormat(locale === "am" ? "am-ET" : locale, { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  const completionLabel = data && `${data.progress.completedTasks} / ${data.progress.totalTasks}`;

  return <>
    <header className="masthead">
      <div className="wrap row">
        <div className="brand">
          <svg aria-hidden="true" viewBox="0 0 40 44" width="36" height="40">
            <path d="M4 40V20Q4 11 20 3Q36 11 36 20V40Z" fill="none" stroke="currentColor" strokeWidth="2"/>
            <path d="M12 40V23Q12 18 20 13Q28 18 28 23V40" fill="none" stroke="currentColor" strokeWidth="2"/>
            <circle cx="20" cy="29" r="3" fill="currentColor"/>
          </svg>
          HASIB
        </div>
        <label className="language">
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/>
          </svg>
          <select id="locale" aria-label={t("language")} value={locale} onChange={event => setLocale(event.target.value as Locale)}>
            {locales.map(item => <option key={item} value={item}>{localeNames[item]}</option>)}
          </select>
        </label>
      </div>
    </header>

    <main className="wrap">
      {dashboard.isError ? (
        <Card role="alert">
          <p>{t("failed")}</p>
          <Button onClick={() => void dashboard.refetch()}>{t("refresh")}</Button>
        </Card>
      ) : !data ? <p role="status">{t("sync")}</p> : <>
        <div className="intro">
          <Eyebrow>{t("today")} · {today}</Eyebrow>
          <h1>{t("greeting")}</h1>
          <p>{t("noJudgment")}</p>
        </div>

        <div className="grid">
          <Card className="intention">
            <Eyebrow>{t("intention")}</Eyebrow>
            <h2>{t("intentionText")}</h2>
            <div className="progress-summary">
              <div>
                <Eyebrow>{t("progress")}</Eyebrow>
                <strong className="number">{data.progress.percentage}%</strong>
              </div>
              <div className="completion">
                <div className="row completion-labels">
                  <span><bdi dir="ltr">{completionLabel}</bdi> {t("openTasks").toLowerCase()}</span>
                  <span>{t("streakSafe")}</span>
                </div>
                <Progress value={data.progress.percentage} />
              </div>
            </div>
          </Card>
          <Card className="focus">
            <div className="row">
              <Eyebrow>{t("focus")}</Eyebrow>
              <span className="timer" dir="ltr">25:00</span>
            </div>
            <p><strong className="number">{data.focusMinutes}</strong> {t("minutes")}</p>
            <p className="hint">{t("focusHint")}</p>
            <Button>{t("begin")}</Button>
          </Card>
          <Card>
            <div className="row">
              <div><Eyebrow>{t("progress")}</Eyebrow><h2>{t("goals")}</h2></div>
              <Button className="link">{t("addGoal")}</Button>
            </div>
            {!data.goals.length && <p className="empty">{t("empty")}</p>}
            {data.goals.map(goal => <div className="goal" key={goal.id}>
              <div className="row"><strong>{goal.title}</strong><span>{goal.progress}%</span></div>
              {goal.description && <p>{goal.description}</p>}
              <Progress value={goal.progress} />
            </div>)}
          </Card>
          <Card>
            <Eyebrow>{t("habits")}</Eyebrow>
            <h2>{t("routine")}</h2>
            {!data.habits.length && <p className="empty">{t("empty")}</p>}
            {data.habits.map((habit, i) => <div key={i} className="row habit">
              <span className={habit.completedToday ? "done" : ""}>{habit.name}</span>
              <small>{habit.streak} {t("days")}</small>
            </div>)}
          </Card>
        </div>

        <div className="grid details">
          <Card>
            <Eyebrow>{t("rewards")}</Eyebrow>
            <div className="row"><strong className="number">{data.rewardsPoints}</strong><Badge tone="gold">{t("points")}</Badge></div>
            <p className="hint">{t("noJudgment")}</p>
          </Card>
          <Card>
            <Eyebrow>{t("sadaqah")}</Eyebrow>
            <h2>{t("service")}</h2>
            <div className="badges">
              {data.recentSadaqah.map((item, index) => <Badge key={index} tone={item.status === "VERIFIED" ? "sage" : "gold"}>
                {translate(locale, item.type)} · {translate(locale, item.status)}
              </Badge>)}
            </div>
          </Card>
          <Card>
            <Eyebrow>{t("tadhkirah")}</Eyebrow>
            <h2>{t("prompt")}</h2>
          </Card>
        </div>
        <footer className="row">
          <span>{t("tagline")}</span>
          <span>{dashboard.isFetching ? t("sync") : !token ? t("preview") : ""}</span>
        </footer>
      </>}
    </main>
  </>;
}
export default App;
