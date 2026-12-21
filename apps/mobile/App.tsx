import { useState } from "react";
import { SafeAreaView, Text, Pressable, View } from "react-native";
import { getDirection, translate, type Locale } from "@hasib/shared";

export default function App() {
  const [locale, setLocale] = useState<Locale>("en");
  const direction = getDirection(locale);
  return <SafeAreaView style={{ flex: 1, backgroundColor: "#F7F5EF", padding: 24 }}><View style={{ direction, gap: 20 }}><Text style={{ color: "#10251F", fontSize: 34, fontWeight: "700" }}>{translate(locale, "appName")}</Text><Text style={{ color: "#10251F", fontSize: 22 }}>{translate(locale, "greeting")}</Text><Text style={{ color: "#202B26" }}>{translate(locale, "noJudgment")}</Text><Pressable onPress={() => setLocale(locale === "en" ? "am" : locale === "am" ? "ar" : "en")} style={{ backgroundColor: "#10251F", padding: 14, borderRadius: 22 }}><Text style={{ color: "#F7F5EF", textAlign: "center" }}>{translate(locale, "language")}: {locale.toUpperCase()}</Text></Pressable></View></SafeAreaView>;
}
