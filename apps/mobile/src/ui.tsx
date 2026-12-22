import { createContext, useContext, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { getDirection, translate, type Locale, type messages } from "@hasib/shared";

export type Label = keyof typeof messages.en;
export const UI = createContext({ locale: "en" as Locale, busy: false });
export function useLabels() {
  const { locale } = useContext(UI);
  return (key: string) => translate(locale, key);
}
export const forest = "#10251F";
export const gold = "#E3C67C";
export const paper = "#F7F5EF";

export const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap" },
  stack: { gap: 14 },
  card: { padding: 19, gap: 13, borderRadius: 22, borderWidth: 1, borderColor: "#E1E5DB", backgroundColor: "#FFF" },
  input: { borderWidth: 1, borderColor: "#BCC8BD", borderRadius: 12, paddingHorizontal: 14, minHeight: 48, color: forest, fontSize: 16 },
});

export function Copy({ children, size = 16, color = forest, bold = false, center = false }: {
  children: ReactNode; size?: number; color?: string; bold?: boolean; center?: boolean;
}) {
  const direction = getDirection(useContext(UI).locale);
  return <Text style={{ fontSize: size, lineHeight: size * 1.36, color, fontWeight: bold ? "700" : "400",
    writingDirection: direction, textAlign: center ? "center" : direction === "rtl" ? "right" : "left" }}>{children}</Text>;
}

export function Card({ title, children }: { title: Label; children: ReactNode }) {
  const t = useLabels();
  return <View style={styles.card}><Copy bold color="#496659" size={14}>{t(title)}</Copy>{children}</View>;
}

export function Action({ label, onPress, subtle = false }: { label: Label; onPress: () => void; subtle?: boolean }) {
  const { busy } = useContext(UI);
  const t = useLabels();
  return <Pressable accessibilityRole="button" disabled={busy} onPress={onPress}
    style={({ pressed }) => ({ backgroundColor: subtle ? "#ECF0E9" : forest, borderRadius: 14,
      minHeight: 46, padding: 12, justifyContent: "center", opacity: busy || pressed ? 0.55 : 1 })}>
    <Copy bold center size={15} color={subtle ? forest : paper}>{t(label)}</Copy>
  </Pressable>;
}

export function Field({ label, ...props }: TextInputProps & { label: Label }) {
  const { locale, busy } = useContext(UI);
  const t = useLabels();
  return <TextInput placeholder={t(label)} accessibilityLabel={t(label)} placeholderTextColor="#52665D"
    editable={!busy} style={styles.input} textAlign={getDirection(locale) === "rtl" ? "right" : "left"} {...props} />;
}

export function Choice<T extends string>({ items, value, select, label }: {
  items: readonly T[]; value: T; select: (item: T) => void; label: (item: T) => string;
}) {
  return <View style={{ flexDirection: "row", gap: 4 }}>
    {items.map(item => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: value === item }}
      onPress={() => select(item)} style={{ flex: 1, paddingVertical: 12, minHeight: 46, justifyContent: "center",
        borderRadius: 14, backgroundColor: value === item ? forest : "transparent" }}>
      <Copy center bold size={13} color={value === item ? paper : forest}>{label(item)}</Copy>
    </Pressable>)}
  </View>;
}
