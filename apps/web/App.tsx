import { Planner } from "./components/planner/Planner.js";
import { Header } from "./components/Header.js";
import { About } from "./components/About.js";
import { Log } from "./components/giving/Log.js";
import { Reminders } from "./components/Reminders.js";
import { Register } from "./components/Register.js";
import { Footer } from "./components/Footer.js";
import { Starter } from "./components/Starter.js";
import { Focus } from "./components/Focus.js";
import { AddItem } from "./components/AddItem.js";
import { Reflection } from "./components/Reflection.js";
import { TaskActions } from "./components/TaskActions.js";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { loginSchema, getDirection, locales, messages, translate, type Locale } from "@hasib/shared";
import { InvalidCredentials, Expired, WebSession } from "./lib/session.js";
import { demoDashboard } from "./lib/api.js";
import { Badge, Button, Card, Empty, RequestError, Eyebrow, Progress } from "./components/ui.js";

function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    try { return locales.find(item => item === localStorage.getItem("hasib.locale")) ?? "en"; }
    catch { return "en"; }
  });
  const [session, setSession] = useState(WebSession.restore);
  const [notice, setNotice] = useState<keyof typeof messages.en>();
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const client = useQueryClient();
  const dashboard = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => session!.dashboard(),
    enabled: !!session,
    retry: false
  });
  const data = preview ? demoDashboard : dashboard.data;

  function resetSession() {
    setSession(null);
    client.removeQueries({ queryKey: ["dashboard"] });
    client.removeQueries({ queryKey: ["donations"] });
  }

  useEffect(() => {
    if (dashboard.error instanceof Expired) {
      resetSession();
      setNotice("expired");
    }
  }, [dashboard.error]);

  function expire() {
    resetSession();
    setNotice("expired");
  }

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const result = loginSchema.safeParse({
      email: String(fields.get("email")).trim(), password: fields.get("password")
    });
    if (!result.success) return setNotice("invalid");
    setBusy(true);
    setNotice(undefined);
    try { setSession(await WebSession.login(result.data.email, result.data.password)); }
    catch (error) { setNotice(error instanceof InvalidCredentials ? "credentials" : "failed"); }
    finally { setBusy(false); }
  }

  async function logout() {
    if (!session) return;
    setBusy(true);
    resetSession();
    setNotice(await session.logout() ? undefined : "logoutOffline");
    setBusy(false);
  }

  const t = (key: keyof typeof messages.en) => translate(locale, key);
  useEffect(() => { try { localStorage.setItem("hasib.locale", locale); } catch { /* Optional preference. */ } document.documentElement.lang = locale; document.documentElement.dir = getDirection(locale); }, [locale]);
  const today = new Intl.DateTimeFormat(locale === "am" ? "am-ET" : locale, { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  const progress = data?.progress ?? demoDashboard.progress;
  const completionLabel = `${progress.completedTasks} / ${progress.totalTasks}`;

  return <>
    <Header locale={locale} setLocale={setLocale}>
      {session && <Button onClick={logout}>{t("logout")}</Button>}
      {preview && <Button onClick={() => setPreview(false)}>{t("login")}</Button>}
    </Header>

    <main className="wrap">
      {!session && !preview ? (
        <>
        <Starter locale={locale} preview={() => { setPreview(true); window.scrollTo(0, 0); }} />
        <div className="entry-tools">
          <Card id="signin" className="sign-in">
            <h2>{t("login")}</h2>
            <p>{t("guest")}</p>
            <form onSubmit={login} method="post">
              <label>{t("email")}<input type="email" name="email" dir="ltr" autoComplete="username" required /></label>
              <label>{t("password")}<input type="password" name="password" autoComplete="current-password" required minLength={8} maxLength={128} /></label>
              {notice && <p role="alert">{t(notice)}</p>}
              <Button type="submit" disabled={busy}>{t(busy ? "sync" : "login")}</Button>
            </form>
          </Card>
          <div>
            <Reminders owner="sample" locale={locale} />
            <Card id="progress" tabIndex={-1}>
              <Eyebrow>{t("preview")}</Eyebrow>
              <h2>{t("progress")}</h2>
              <p><bdi dir="ltr">{completionLabel}</bdi> {t("openTasks").toLowerCase()}</p>
              <Progress value={demoDashboard.progress.percentage} />
            </Card>
          </div>
        </div>
        </>
      ) : dashboard.isError && !data ? (
        <Card><RequestError locale={locale} retry={() => void dashboard.refetch()} /></Card>
      ) : !data ? <p role="status">{t("sync")}</p> : <>
        {dashboard.isError && <RequestError locale={locale} retry={() => void dashboard.refetch()} />}
        <div className="intro">
          <Eyebrow>{t("today")} · {today}</Eyebrow>
          <h1>{t("greeting")}</h1>
          <p>{t("noJudgment")}</p>
        </div>

        <Reminders key={data.userId ?? "sample"} owner={data.userId ?? "sample"} locale={locale} />
        <div className="grid">
          <Card className="intention">
            <Eyebrow>{t("intention")}</Eyebrow>
            <h2>{t("intentionText")}</h2>
            {session && data.userId && <Reflection key={data.userId}
              userId={data.userId} session={session} locale={locale} expire={expire} />}
            <div className="progress-summary" id="progress" tabIndex={-1}>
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
          <Focus key={data.userId ?? "preview"} owner={data.userId ?? "preview"}
            locale={locale} minutes={data.focusMinutes} />
          <Card>
            <div className="row">
              <div><Eyebrow>{t("progress")}</Eyebrow><h2>{t("goals")}</h2></div>
              {session && <AddItem session={session} locale={locale}
                reload={() => dashboard.refetch()} expire={expire} />}
            </div>
            {!data.goals.length && <Empty locale={locale} />}
            {data.goals.map(goal => <div className="goal" key={goal.id}>
              <div className="row"><strong>{goal.title}</strong><span>{goal.progress}%</span></div>
              {goal.description && <p>{goal.description}</p>}
              <Progress value={goal.progress} />
              {session && <>
                <TaskActions tasks={(data.tasks ?? []).filter(task => task.goalId === goal.id)}
                  locale={locale} session={session} reload={() => dashboard.refetch()} expire={expire} />
                {goal.status === "ACTIVE" && <AddItem goalId={goal.id} session={session}
                  locale={locale} reload={() => dashboard.refetch()} expire={expire} />}
              </>}
            </div>)}
          </Card>
          <Card>
            <Eyebrow>{t("habits")}</Eyebrow>
            <h2>{t("routine")}</h2>
            {!data.habits.length && <Empty locale={locale} />}
            {data.habits.map((habit, i) => <div key={i} className="row habit">
              <span className={habit.completedToday ? "done" : ""}>{habit.name}</span>
              <small>{habit.streak} {t("days")}</small>
            </div>)}
          </Card>
        </div>

        <Planner key={"planner-" + (data.userId ?? "sample")} owner={data.userId ?? "sample"} locale={locale} />
        <div className="grid details">
          <Card>
            <Eyebrow>{t("rewards")}</Eyebrow>
            <div className="row"><strong className="number">{data.rewardsPoints}</strong><Badge tone="gold">{t("points")}</Badge></div>
            <p className="hint">{t("noJudgment")}</p>
          </Card>
          <Card>
            <Eyebrow>{t("sadaqah")}</Eyebrow>
            <h2>{t("service")}</h2>
            {!data.recentSadaqah.length && <Empty locale={locale} />}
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
        {session && data.userId && <Log key={"giving-" + data.userId} owner={data.userId} session={session}
          locale={locale} refresh={() => dashboard.refetch()} expire={expire} />}
        <p role="status">{dashboard.isFetching ? t("sync") : preview ? t("preview") : ""}</p>
      </>}
      <About locale={locale} />
    </main>
    <Footer locale={locale}>
      {!session && <Register locale={locale} disabled={busy} signedIn={client => {
        setPreview(false);
        setNotice(undefined);
        setSession(client);
      }} />}
    </Footer>
  </>;
}
export default App;
