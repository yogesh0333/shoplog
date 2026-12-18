import { f, styles } from "../theme";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { LucideIcon } from "lucide-react-native";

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
