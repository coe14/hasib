import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, StatusBar, View } from "react-native";
import { getDirection, locales, translate, type DashboardDto, type GoalDetailDto, type Locale } from "@hasib/shared";
import { ApiError, restoreSession, signIn, type Client } from "./src/api";
import { StorageError } from "./src/sessionStore";
import { Action, Card, Choice, Copy, Field, forest, paper, styles, UI, type Label } from "./src/ui";
import { Today } from "./src/Today";
import { Giving, Goals } from "./src/Records";

const tabs = ["today", "goals", "sadaqah", "account"] as const;
type Tab = typeof tabs[number];

export default function App() {
  const [locale, setLocale] = useState<Locale>("en");
  const t = (key: string) => translate(locale, key);
  const [tab, setTab] = useState<Tab>("today");
  const [api, setApi] = useState<Client>();
  const [dashboard, setDashboard] = useState<DashboardDto>();
  const [goals, setGoals] = useState<GoalDetailDto[]>([]);
  const [register, setRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [restoring, setRestoring] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Label>();
  const lock = useRef(false);
  const scroll = useRef<ScrollView>(null);

  function navigate(next: Tab) {
    setTab(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  function clearSession() {
    setApi(undefined);
    setDashboard(undefined);
    setGoals([]);
    setRegister(false);
    setPassword("");
    setEmail("");
    setName("");
    navigate("account");
  }
  async function run(operation: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await operation();
    } catch (e) {
      if (e instanceof StorageError || (e instanceof ApiError && e.key === "expired")) clearSession();
      setError(e instanceof StorageError ? "storage" : e instanceof ApiError ? e.key : "failed");
      scroll.current?.scrollTo({ y: 0 });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function load(client: Client) {
    // Don't release the UI lock while a sibling request may still be rotating credentials.
    const [summary, details] = await Promise.allSettled([client.dashboard(), client.goals()]);
    for (const result of [summary, details]) {
      if (result.status === "rejected" && (result.reason instanceof StorageError ||
        result.reason instanceof ApiError && result.reason.key === "expired")) throw result.reason;
    }
    if (summary.status === "rejected") throw summary.reason;
    if (details.status === "rejected") throw details.reason;
    setDashboard(summary.value);
    setGoals(details.value);
  }
  useEffect(() => {
    let active = true;
    void restoreSession().then(async client => {
      if (!active || !client) return;
      setApi(client);
      await run(() => load(client));
    }).catch(e => {
      if (active) setError(e instanceof StorageError ? "storage" : "configure");
    }).finally(() => {
      if (active) setRestoring(false);
    });
    return () => { active = false; };
  }, []);

  function save(operation: () => Promise<void>) {
    if (!api) return;
    void run(async () => { await operation(); await load(api); });
  }
  function authenticate() {
    void run(async () => {
      const client = await signIn(email, password, register ? name : undefined);
      setPassword("");
      setApi(client);
      navigate("today");
      await load(client);
    });
  }

  if (restoring) return <SafeAreaView style={{ flex: 1, backgroundColor: paper, justifyContent: "center" }}>
    <ActivityIndicator color={forest} accessibilityLabel={t("sync")} />
  </SafeAreaView>;

  return <UI.Provider value={{ locale, busy }}>
    <SafeAreaView style={{ flex: 1, backgroundColor: paper, paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0 }}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1, direction: getDirection(locale), width: "100%", maxWidth: 680, alignSelf: "center" }}>
        <View style={[styles.row, { paddingHorizontal: 18, paddingVertical: 8 }]}>
          <View style={{ flex: 1 }}><Copy bold size={22}>{t("appName")}</Copy></View>
          {busy && <ActivityIndicator color={forest} accessibilityLabel={t("sync")} />}
          <View style={{ width: 160 }}>
            <Choice items={locales} value={locale} select={setLocale} label={item => item.toUpperCase()} />
          </View>
        </View>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, gap: 16 }}>
          <Copy size={30} bold>{t(tab)}</Copy>
          {error && <View accessibilityLiveRegion="polite"><Copy color="#943621">{t(error)}</Copy></View>}
          {!api && tab !== "account" && <Card title="account">
            <Copy>{t("guest")}</Copy><Action label="login" onPress={() => navigate("account")} />
          </Card>}
          <View style={[styles.stack, tab !== "today" && { display: "none" }]}><Today data={dashboard} /></View>
          {api && <>
            <View style={[styles.stack, tab !== "goals" && { display: "none" }]}>
              <Goals api={api} goals={goals} save={save} />
            </View>
            <View style={[styles.stack, tab !== "sadaqah" && { display: "none" }]}>
              <Giving api={api} records={dashboard?.recentSadaqah ?? []} save={save} />
            </View>
            <Action label="refresh" subtle onPress={() => run(() => load(api))} />
          </>}
          {tab === "account" && (api
            ? <Card title="email"><Copy>{api.email}</Copy>
              <Action label="logout" onPress={() => run(async () => { clearSession(); await api.logout(); })} />
            </Card>
            : <Card title={register ? "register" : "login"}>
              {register && <Field label="name" value={name} onChangeText={setName} />}
              <Field label="email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
              <Field label="password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" onSubmitEditing={authenticate} />
              <Action label={register ? "register" : "login"} onPress={authenticate} />
              <Action subtle label={register ? "login" : "register"} onPress={() => { setRegister(!register); setError(undefined); }} />
            </Card>)}
        </ScrollView>
        <View style={{ padding: 10, paddingBottom: Platform.OS === "android" ? 32 : 10, backgroundColor: "#FFF" }}>
          <Choice items={tabs} value={tab} select={navigate} label={t} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </UI.Provider>;
}
