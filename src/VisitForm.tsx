import { useEffect, useRef, useState } from "react";
import {
  Alert,
  BackHandler,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as Picker from "expo-image-picker";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import {
  ArrowLeft,
  Camera,
  Check,
  CircleMinus,
  Clock3,
  PackageCheck,
  Store,
  X,
  LockKeyhole,
} from "lucide-react-native";
import { outcomes, type Outcome } from "./store";
import { Action, c, f, styles as s } from "./ui";
import type { Visits } from "./useVisits";

const icons = {
  "Order placed": PackageCheck,
  "Follow-up": Clock3,
  "No order": CircleMinus,
  "Shop closed": Store,
};

async function getPhoto(camera: boolean) {
  if (camera && !(await Picker.requestCameraPermissionsAsync()).granted) {
    Alert.alert(
      "Camera access needed",
      "Allow camera access in Settings or choose an existing photo.",
    );
    return;
  }
  const pick = camera
    ? Picker.launchCameraAsync
    : Picker.launchImageLibraryAsync;
  const result = await pick({ mediaTypes: ["images"], quality: 1 });
  if (result.canceled) return;
  const { uri, width, height } = result.assets[0];
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > 1024)
    context.resize(width >= height ? { width: 1024 } : { height: 1024 });
  const image = await context.renderAsync();
  const { base64 } = await image.saveAsync({
    format: SaveFormat.JPEG,
    compress: 0.72,
    base64: true,
  });
  if (!base64) throw new Error("Missing JPEG");
  return "data:image/jpeg;base64," + base64;
}

export function VisitForm({
  close,
  save,
}: {
  close: () => void;
  save: Visits["save"];
}) {
  const [shop, setShop] = useState("");
  const [outcome, setOutcome] = useState<Outcome>();
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [working, setWorking] = useState<"photo" | "saving" | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const saving = useRef(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  function back() {
    if (working) return;
    if (!shop && !outcome && !note && !photo) return close();
    Alert.alert("Discard visit?", "Your unsaved changes will be lost.", [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: close },
    ]);
  }
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      back();
      return true;
    });
    return () => listener.remove();
  });

  async function attach(camera: boolean) {
    setWorking("photo");
    try {
      const data = await getPhoto(camera);
      if (data) setPhoto(data);
    } catch {
      Alert.alert(
        "Couldn’t add photo",
        "Try a different photo or save the visit without one.",
      );
    } finally {
      setWorking(null);
    }
  }

  async function submit() {
    if (saving.current || working) return;
    if (!shop.trim() || !outcome) {
      setShowErrors(true);
      scroll.current?.scrollTo({ y: 0 });
      return;
    }
    saving.current = true;
    setWorking("saving");
    try {
      await save({ shop: shop.trim(), outcome, note: note.trim(), photo });
      close();
    } catch {
      saving.current = false;
      setWorking(null);
      Alert.alert(
        "Visit wasn’t saved",
        "Check the available space on this phone and try again. Your entry is still here.",
      );
    }
  }
  return (
    <SafeAreaView edges={["top"]} style={s.screen}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={[s.row, { padding: 20, gap: 14 }]}>
          <Pressable
            accessibilityLabel="Back"
            accessibilityRole="button"
            hitSlop={10}
            onPress={back}
            style={a.back}
          >
            <ArrowLeft color={c.ink} size={22} />
          </Pressable>
          <Text style={[s.heading, { fontSize: 25 }]}>Log visit</Text>
        </View>
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingVertical: 8,
            gap: 22,
          }}
        >
          <View style={a.field}>
            <Text style={s.label}>Shop name</Text>
            <TextInput
              accessibilityLabel="Shop name"
              style={a.input}
              value={shop}
              onChangeText={setShop}
              placeholder="Enter shop name"
              autoCapitalize="words"
              placeholderTextColor="#7C8B86"
              maxLength={120}
              editable={!working}
            />
            {showErrors && !shop.trim() && (
              <Text style={a.error}>Enter a shop name.</Text>
            )}
          </View>
          <View style={a.field}>
            <Text style={s.label}>Outcome</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
              {outcomes.map((key) => {
                const selected = outcome === key;
                const Icon = icons[key];
                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    disabled={!!working}
                    key={key}
                    style={[s.row, a.option, selected && a.selected]}
                    onPress={() => setOutcome(key)}
                  >
                    <Icon size={19} color={selected ? c.action : c.muted} />
                    <Text
                      style={[
                        s.label,
                        {
                          fontSize: 14,
                          flexShrink: 1,
                          color: selected ? c.action : c.ink,
                        },
                      ]}
                    >
                      {key}
                    </Text>
                    {selected && (
                      <View style={a.tick}>
                        <Check size={11} strokeWidth={3} color="white" />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
            {showErrors && !outcome && (
              <Text style={a.error}>Choose an outcome.</Text>
            )}
          </View>
          <View style={a.field}>
            <View style={s.row}>
              <Text style={s.label}>Note</Text>
              <Text style={s.small}>Optional</Text>
            </View>
            <TextInput
              multiline
              textAlignVertical="top"
              accessibilityLabel="Note"
              value={note}
              onChangeText={setNote}
              editable={!working}
              maxLength={1000}
              placeholder="Anything to remember?"
              placeholderTextColor="#7C8B86"
              style={[a.input, { height: 106 }]}
            />
          </View>
          <View style={a.field}>
            <View style={s.row}>
              <Text style={s.label}>Shop photo</Text>
              <Text style={s.small}>Optional</Text>
            </View>
            {photo ? (
              <View>
                <Image
                  source={{ uri: photo }}
                  style={{ height: 160, borderRadius: 14 }}
                />
                <Pressable
                  accessibilityLabel="Remove photo"
                  disabled={!!working}
                  onPress={() => setPhoto(null)}
                  style={[a.back, { position: "absolute", top: 10, right: 10 }]}
                >
                  <X size={20} color={c.green} />
                </Pressable>
              </View>
            ) : (
              <Pressable
                style={[s.row, a.photo]}
                disabled={!!working}
                onPress={() =>
                  Alert.alert("Shop photo", undefined, [
                    { text: "Take photo", onPress: () => attach(true) },
                    {
                      text: "Choose from library",
                      onPress: () => attach(false),
                    },
                    { text: "Cancel", style: "cancel" },
                  ])
                }
              >
                <Camera color={c.action} size={22} />
                <Text style={[s.label, { color: c.action }]}>
                  {working === "photo" ? "Preparing photo…" : "Add photo"}
                </Text>
              </Pressable>
            )}
          </View>
        </ScrollView>
        <View style={[s.row, { justifyContent: "center", paddingTop: 10 }]}>
          <LockKeyhole size={14} color={c.muted} />
          <Text style={s.small}>Saves on this device, even offline</Text>
        </View>
        <Action
          label={working === "saving" ? "Saving…" : "Save visit"}
          icon={Check}
          onPress={submit}
          disabled={!!working}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const a = StyleSheet.create({
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "white",
    borderColor: c.line,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  field: { gap: 9 },
  input: {
    padding: 14,
    minHeight: 54,
    backgroundColor: "white",
    borderColor: c.line,
    borderRadius: 14,
    borderWidth: 1,
    fontFamily: f.normal,
    fontSize: 16,
    color: c.ink,
  },
  option: {
    flexBasis: "46%",
    flexGrow: 1,
    minHeight: 55,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: c.line,
    backgroundColor: "white",
  },
  selected: { backgroundColor: "#E2F4E9", borderColor: c.action },
  tick: {
    position: "absolute",
    right: -3,
    top: -4,
    borderRadius: 12,
    backgroundColor: c.action,
    padding: 3,
  },
  error: { color: "#A5381B", fontFamily: f.strong },
  photo: {
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#9CBBB0",
    minHeight: 62,
    justifyContent: "center",
    backgroundColor: "#EDF5EE",
  },
});
