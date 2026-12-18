import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { LucideIcon } from "lucide-react-native";

export const c = {
  green: "#10463B",
  action: "#11634F",
  ink: "#172F2B",
  muted: "#5D716C",
  line: "#DDE5DF",
  paper: "#F6F8F4",
  mint: "#D9F4E4",
  orange: "#FF8951",
  amber: "#99500B",
};
export const f = { normal: "Medium", strong: "Bold", title: "ExtraBold" };
export const dateLabel = (date: Date) =>
  date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
export const timeLabel = (time: number) =>
  new Date(time).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.paper },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  heading: {
    fontFamily: f.title,
    fontSize: 29,
    letterSpacing: -1,
    color: c.ink,
  },
  body: { fontFamily: f.normal, fontSize: 15, lineHeight: 22, color: c.muted },
  label: { fontFamily: f.strong, fontSize: 15, color: c.ink },
  small: { fontFamily: f.strong, fontSize: 13, color: c.muted },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 10,
  },
  button: {
    backgroundColor: c.action,
    minHeight: 56,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 9,
  },
  footer: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: c.paper },
});

export function Action({
  label,
  icon: Icon,
  onPress,
  disabled = false,
}: {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  disabled?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.footer,
        { paddingBottom: Math.max(16, insets.bottom + 8) },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          { opacity: disabled ? 0.55 : pressed ? 0.8 : 1 },
        ]}
      >
        <Icon size={22} strokeWidth={2.5} color="white" />
        <Text style={{ fontFamily: f.title, fontSize: 17, color: "white" }}>
          {label}
        </Text>
      </Pressable>
    </View>
  );
}
