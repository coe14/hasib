import { Dashboard } from "./components/Dashboard.js";
import { sample } from "./lib/sample.js";
import { Header } from "./components/Header.js";
import { About } from "./components/About.js";
import { Reminders } from "./components/Reminders.js";
import { Register } from "./components/Register.js";
import { Footer } from "./components/Footer.js";
import { Starter } from "./components/Starter.js";
import { HomeCards } from "./components/HomeCards.js";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { loginSchema, getDirection, locales, messages, translate, type Locale } from "@hasib/shared";
import { InvalidCredentials, Expired, WebSession } from "./lib/session.js";
import { demoDashboard } from "./lib/api.js";
import { Button, Card, RequestError, Eyebrow, Progress } from "./components/ui.js";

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
  const data = preview ? sample(locale) : dashboard.data;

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
  const progress = data?.progress ?? demoDashboard.progress;
  const completionLabel = `${progress.completedTasks} / ${progress.totalTasks}`;

  return <>
    <Header leavePreview={preview ? () => setPreview(false) : undefined}
      mode={preview ? "preview" : session && data ? "signed" : undefined} locale={locale} setLocale={setLocale}>
      {session && <Button onClick={logout}>{t("logout")}</Button>}
      {preview && <Button onClick={() => setPreview(false)}>{t("login")}</Button>}
    </Header>

    <main className="wrap">
      {!session && !preview ? (
        <>
        <Starter locale={locale} preview={() => { setPreview(true); window.scrollTo(0, 0); }} />
        <HomeCards locale={locale} preview={() => setPreview(true)} />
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
        <Dashboard key={data.userId ?? "preview"} data={data} session={session} locale={locale}
          reload={() => dashboard.refetch({ throwOnError: true })} expire={expire} />
        <p role="status">{dashboard.isFetching ? t("sync") : preview ? t("preview") : ""}</p>
      </>}
      <About locale={locale} />
    </main>
    <Footer locale={locale} leavePreview={preview ? () => setPreview(false) : undefined}>
      {!session && <Register locale={locale} disabled={busy} signedIn={client => {
        setPreview(false);
        setNotice(undefined);
        setSession(client);
      }} />}
    </Footer>
  </>;
}
export default App;
