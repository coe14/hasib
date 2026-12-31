import { GrowthPath } from "./components/GrowthPath.js";
import { PointerFollower } from "./components/PointerFollower.js";
import { copy } from "./lib/copy.js";
import { Dashboard } from "./components/Dashboard.js";
import { sample } from "./lib/sample.js";
import { Header } from "./components/Header.js";
import { About, Maintainer } from "./components/About.js";
import { Register } from "./components/Register.js";
import { Footer } from "./components/Footer.js";
import { Starter } from "./components/Starter.js";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { loginSchema, getDirection, locales, messages, translate, type Locale } from "@hasib/shared";
import { InvalidCredentials, Expired, WebSession } from "./lib/session.js";
import { Button, Card, RequestError } from "./components/ui.js";

function openDialog(node: HTMLDialogElement | null) {
  node?.showModal();
}

const sampleSections = new Set(["#dashboard", "#reminders", "#progress", "#overview", "#planner", "#goals", "#reflections", "#sadaqah"]);

function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    try { return locales.find(item => item === localStorage.getItem("hasib.locale")) ?? "en"; }
    catch { return "en"; }
  });
  const [session, setSession] = useState(WebSession.restore);
  const [notice, setNotice] = useState<keyof typeof messages.en>();
  const [busy, setBusy] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [about, setAbout] = useState(() => location.hash === "#about");
  const [preview, setPreview] = useState(() => !session && sampleSections.has(location.hash));
  const client = useQueryClient();
  const dashboard = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => session!.dashboard(),
    enabled: !!session,
    retry: false
  });
  const data = preview ? sample(locale) : dashboard.data;

  // Fragment history also drives preview entry and exit via the brand and Back/Forward.
  useEffect(() => {
    function syncRoute() {
      setAbout(location.hash === "#about");
      if (session) return;
      if (!location.hash || location.hash === "#home") setPreview(false);
      else if (sampleSections.has(location.hash)) setPreview(true);
    }
    window.addEventListener("hashchange", syncRoute);
    return () => window.removeEventListener("hashchange", syncRoute);
  }, [session]);

  const boardReady = !!data;
  useEffect(() => {
    if (!about && (!boardReady || !sampleSections.has(location.hash))) return;
    const section = document.getElementById(location.hash.slice(1));
    section?.focus({ preventScroll: true });
    section?.scrollIntoView();
  }, [boardReady, about]);

  function resetSession() {
    window.location.hash = "home";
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
    try {
      const client = await WebSession.login(result.data.email, result.data.password);
      setSigningIn(false);
      setPreview(false);
      window.location.hash = "dashboard";
      setSession(client);
    } catch (error) { setNotice(error instanceof InvalidCredentials ? "credentials" : "failed"); }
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
  return <>
    <PointerFollower />
    <Header leavePreview={preview ? () => setPreview(false) : undefined}
      mode={preview ? "preview" : session && data ? "signed" : undefined} locale={locale} setLocale={setLocale}>
      {session && <Button onClick={logout}>{t("logout")}</Button>}
      {preview && <Button aria-haspopup="dialog" onClick={() => setSigningIn(true)}>{t("login")}</Button>}
    </Header>

    {signingIn && !session && (
      <dialog className="sign-in" aria-labelledby="signin-title" ref={openDialog}
        onCancel={event => { if (busy) event.preventDefault(); }}
        onClose={() => { setSigningIn(false); setNotice(undefined); }}>
        <h2 id="signin-title">{t("login")}</h2>
        <p>{t("guest")}</p>
        <form onSubmit={login} method="post">
          <label>{t("email")}<input type="email" name="email" dir="ltr" autoComplete="username" required /></label>
          <label>{t("password")}<input type="password" name="password" autoComplete="current-password" required minLength={8} maxLength={128} /></label>
          {notice && <p role="alert">{t(notice)}</p>}
          <Button type="submit" disabled={busy}>{t(busy ? "sync" : "login")}</Button>
          <Button className="link" disabled={busy} onClick={event => event.currentTarget.closest("dialog")?.close()}>
            {copy(locale, "cancel")}
          </Button>
        </form>
      </dialog>
    )}
    <main className="wrap">
      {(session || preview) && !signingIn && notice && <p role="alert">{t(notice)}</p>}
      {about && <About locale={locale} />}
      {!about && !session && !preview && <>
        <Starter locale={locale} notice={!signingIn && notice ? t(notice) : undefined}
          signIn={() => setSigningIn(true)} />
        <GrowthPath locale={locale} />
      </>}
      {/* Keep in-progress Dashboard work mounted while reading About. */}
      {(session || preview) && <div hidden={about}>
        {dashboard.isError && !data ? (
          <Card><RequestError error={dashboard.error} locale={locale} retry={() => void dashboard.refetch()} /></Card>
        ) : !data ? <p role="status">{t("sync")}</p> : <>
          {dashboard.isError && <RequestError error={dashboard.error} locale={locale} retry={() => void dashboard.refetch()} />}
          <Dashboard key={data.userId ?? "preview"} data={data} session={session} locale={locale}
            reload={() => dashboard.refetch({ throwOnError: true })} expire={expire} />
          <p role="status">{dashboard.isFetching ? t("sync") : preview ? t("preview") : ""}</p>
        </>}
      </div>}
      <Maintainer locale={locale} />
    </main>
    <Footer locale={locale} leavePreview={preview ? () => setPreview(false) : undefined}>
      {!session && <Register locale={locale} disabled={busy} signedIn={client => {
        setPreview(false);
        setNotice(undefined);
        window.location.hash = "dashboard";
        setSession(client);
      }} />}
    </Footer>
  </>;
}
export default App;
