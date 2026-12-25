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

const localeNames: Record<Locale, string> = { en: "EN", am: "አማ", ar: "عربي" };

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
        <div className="row">
        <label className="language">
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
            <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/>
          </svg>
          <select id="locale" aria-label={t("language")} value={locale} onChange={event => setLocale(event.target.value as Locale)}>
            {locales.map(item => <option key={item} value={item}>{localeNames[item]}</option>)}
          </select>
        </label>
        {session && <Button onClick={logout}>{t("logout")}</Button>}
        {preview && <Button onClick={() => setPreview(false)}>{t("login")}</Button>}
        </div>
      </div>
    </header>

    <main className="wrap">
      {!session && !preview ? (
        <>
        <Starter locale={locale} preview={() => { setPreview(true); window.scrollTo(0, 0); }} />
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
    </main>
    <Footer locale={locale} change={setLocale}>
      {!session && <Register locale={locale} disabled={busy} signedIn={client => {
        setPreview(false);
        setNotice(undefined);
        setSession(client);
      }} />}
    </Footer>
  </>;
}
export default App;
