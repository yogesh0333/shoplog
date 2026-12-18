import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SQLiteProvider, type SQLiteDatabase } from "expo-sqlite";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  useFonts,
  Manrope_500Medium,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from "@expo-google-fonts/manrope";
import { VisitStore } from "./src/store";
import { useVisits } from "./src/useVisits";
import { Today } from "./src/Today";
import { VisitForm } from "./src/VisitForm";
import { styles } from "./src/ui";

const initialize = (db: SQLiteDatabase) => new VisitStore(db).init();

function Shoplog() {
  const visits = useVisits();
  const [editing, setEditing] = useState(false);
  if (editing)
    return <VisitForm save={visits.save} close={() => setEditing(false)} />;
  return <Today visits={visits} add={() => setEditing(true)} />;
}

export default function App() {
  const [failed, setFailed] = useState(false);
  const [fonts, fontError] = useFonts({
    Medium: Manrope_500Medium,
    Bold: Manrope_700Bold,
    ExtraBold: Manrope_800ExtraBold,
  });
  return (
    <SafeAreaProvider>
      {!fonts && !fontError ? (
        <ActivityIndicator style={{ flex: 1 }} />
      ) : failed ? (
        <View style={styles.center}>
          <Text style={styles.label}>Couldn’t open the visit log.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setFailed(false)}
            hitSlop={12}
          >
            <Text style={styles.body}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <SQLiteProvider
          databaseName="shoplog.db"
          onInit={initialize}
          onError={() => setFailed(true)}
        >
          <Shoplog />
        </SQLiteProvider>
      )}
    </SafeAreaProvider>
  );
}
