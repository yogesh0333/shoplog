import { useState, useEffect } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CloudCheck,
  CloudOff,
  CloudAlert,
  Clock3,
  Plus,
  Store,
  CalendarDays,
  Wifi,
  ChevronDown,
} from "lucide-react-native";
import { Action } from "../components/Action";
import { c, f, styles as s } from "../theme";
import { EmptyMap, Skyline } from "../components/Artwork";
import { SyncPanel } from "../components/SyncPanel";
import type { Visits } from "../hooks/useVisits";
import type { Summary } from "../models/Visit";
import { dateLabel, timeLabel } from "../utils/dates";

const tabs = ["All", "Pending", "Synced"] as const;
type Filter = (typeof tabs)[number];

export function TodayScreen({
  visits,
  add,
}: {
  visits: Visits;
  add: () => void;
}) {
  const { rows, online, outage, error, today, loadPhoto } = visits;
  const [filter, setFilter] = useState<Filter>("All");
  const [panel, setPanel] = useState(false);
  const { top } = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const pending = rows?.filter((v) => v.syncedAt === null) ?? [];
  const synced = rows?.filter((v) => v.syncedAt !== null) ?? [];
  const lists = { All: rows ?? [], Pending: pending, Synced: synced };
  const Signal = !online ? CloudOff : outage ? CloudAlert : Wifi;
  const status =
    online === null
      ? "Checking"
      : !online
        ? "Offline"
        : outage
          ? "Sync issue"
          : "Online";
  const empty = !rows?.length;
  return (
    <View style={s.screen}>
      <StatusBar style="light" />
      <View style={[a.header, { paddingTop: top + 12 }]}>
        <View style={[s.row, { justifyContent: "space-between" }]}>
          <View style={[s.row, { gap: 1 }]}>
            <Image
              style={{ width: 41, height: 41, marginLeft: -8 }}
              source={require("../../assets/icon.png")}
            />
            <Text style={a.brand}>Shoplog</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Open sync status"
            hitSlop={7}
            style={[s.row, a.signal]}
            onPress={() => setPanel(true)}
          >
            <Signal
              size={16}
              color={online && !outage ? "#ACEDC9" : "#FFCA98"}
            />
            <Text style={[s.small, { color: "white" }]}>{status}</Text>
            <ChevronDown size={15} color="#CDDFD8" />
          </Pressable>
        </View>
        {width / fontScale >= 355 && (
          <View style={{ position: "absolute", right: 0, bottom: 0 }}>
            <Skyline />
          </View>
        )}
        <Text style={[s.heading, { color: "white", marginTop: 24 }]}>
          Today’s visits
        </Text>
        <View style={[s.row, { marginTop: 6 }]}>
          <CalendarDays size={15} color="#C0DAD0" />
          <Text
            style={{ fontFamily: f.normal, fontSize: 14, color: "#D3E8DF" }}
          >
            {dateLabel(today)}
          </Text>
        </View>
      </View>
      {error && (
        <Pressable style={a.warning} onPress={visits.retry}>
          <Text style={s.label}>Couldn’t refresh visits. Tap to retry.</Text>
        </Pressable>
      )}
      {!error && (!online || outage) && online !== null && (
        <Pressable style={a.warning} onPress={() => setPanel(true)}>
          <Text style={[s.small, { color: c.amber }]}>
            {!online
              ? "Saved on this device. Sync resumes when online."
              : "Demo failure is on. Tap to manage sync."}
          </Text>
        </Pressable>
      )}
      {!empty && (
        <View style={a.tabs}>
          {tabs.map((tab) => {
            const chosen = filter === tab;
            return (
              <Pressable
                key={tab}
                accessibilityRole="tab"
                accessibilityState={{ selected: chosen }}
                onPress={() => setFilter(tab)}
                style={[s.row, a.tab, chosen && { borderColor: c.action }]}
              >
                <Text
                  style={[
                    s.label,
                    { fontSize: 14, color: chosen ? c.action : c.muted },
                  ]}
                >
                  {tab}
                </Text>
                <Text
                  style={[
                    s.small,
                    a.count,
                    chosen && { color: "white", backgroundColor: c.action },
                  ]}
                >
                  {lists[tab].length}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {rows === null ? (
        <View style={s.center}>
          {!error && <ActivityIndicator color={c.action} />}
        </View>
      ) : (
        <FlatList
          data={lists[filter]}
          keyExtractor={(v) => v.id}
          renderItem={({ item }) => (
            <VisitCard visit={item} loadPhoto={loadPhoto} />
          )}
          contentContainerStyle={{ flexGrow: 1, padding: 18, gap: 12 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={s.center}>
              {empty ? <EmptyMap /> : <CloudCheck color={c.action} size={40} />}
              <Text
                style={[
                  s.heading,
                  { fontSize: 21, letterSpacing: -0.6, textAlign: "center" },
                ]}
              >
                {empty
                  ? "No visits yet"
                  : filter === "Pending"
                    ? "All caught up"
                    : "No synced visits yet"}
              </Text>
              <Text style={[s.body, { textAlign: "center", maxWidth: 260 }]}>
                {empty
                  ? "Log your first stop of the day. You can save visits even when you’re offline."
                  : filter === "Pending"
                    ? "All of today’s visits have synced."
                    : "Your visits will appear here once they sync."}
              </Text>
            </View>
          }
        />
      )}
      <Action label="Log visit" icon={Plus} onPress={add} />
      {panel && <SyncPanel visits={visits} close={() => setPanel(false)} />}
    </View>
  );
}

function VisitCard({
  visit: v,
  loadPhoto,
}: {
  visit: Summary;
  loadPhoto: Visits["loadPhoto"];
}) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const synced = v.syncedAt !== null;
  const Icon = synced ? CloudCheck : Clock3;
  const color = synced ? c.action : c.amber;
  useEffect(() => {
    if (v.hasPhoto)
      loadPhoto(v.id)
        .then(setPhoto)
        .catch(() => setPhoto(null));
  }, [loadPhoto, v.hasPhoto, v.id]);
  const [bg, fg] = {
    "Order placed": ["#DBF3E4", "#11634F"],
    "Follow-up": ["#E3ECFF", "#345799"],
    "No order": ["#FCEBDC", "#A0502A"],
    "Shop closed": ["#ECE9F7", "#695396"],
  }[v.outcome];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      onPress={() => setExpanded(!expanded)}
      style={a.card}
    >
      <View style={[s.row, { gap: 12 }]}>
        {photo ? (
          <Image source={{ uri: photo }} style={a.tile} />
        ) : (
          <View style={[a.tile, { backgroundColor: bg }]}>
            <Store size={23} color={fg} />
          </View>
        )}
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={a.shop} numberOfLines={expanded ? undefined : 1}>
            {v.shop}
          </Text>
          <Text style={s.small}>{timeLabel(v.createdAt)}</Text>
        </View>
        <View
          style={[
            s.row,
            a.badge,
            { backgroundColor: synced ? "#E6F6ED" : "#FFF1D9" },
          ]}
        >
          <Icon size={15} color={color} />
          <Text style={[s.small, { fontSize: 12, color }]}>
            {synced ? "Synced" : "Pending"}
          </Text>
        </View>
      </View>
      <View style={[s.row, { gap: 6 }]}>
        <View
          style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: fg }}
        />
        <Text style={[s.label, { color: fg, fontSize: 14 }]}>{v.outcome}</Text>
      </View>
      {!!v.note && (
        <Text
          numberOfLines={expanded ? undefined : 2}
          style={[s.body, { marginTop: -7, fontSize: 14 }]}
        >
          {v.note}
        </Text>
      )}
      {expanded && photo && (
        <Image
          source={{ uri: photo }}
          resizeMode="contain"
          style={{ height: 225, borderRadius: 12, backgroundColor: c.paper }}
        />
      )}
      {expanded && (
        <Text style={s.small}>
          {synced
            ? "Synced at " + timeLabel(v.syncedAt!)
            : v.attempts
              ? "Last attempt failed. Will retry automatically."
              : "Saved on this device, waiting to sync."}
        </Text>
      )}
    </Pressable>
  );
}
const a = StyleSheet.create({
  header: {
    backgroundColor: c.green,
    paddingHorizontal: 21,
    paddingBottom: 25,
    overflow: "hidden",
  },
  brand: {
    fontFamily: f.title,
    fontSize: 22,
    letterSpacing: -0.8,
    color: "#FFFFF8",
  },
  signal: {
    backgroundColor: "#28594F",
    borderWidth: 1,
    borderColor: "#477267",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 24,
    gap: 6,
  },
  tabs: {
    flexDirection: "row",
    paddingHorizontal: 18,
    borderBottomWidth: 1,
    borderColor: c.line,
  },
  tab: {
    flexGrow: 1,
    justifyContent: "center",
    paddingVertical: 15,
    borderBottomWidth: 2,
    borderColor: "transparent",
    gap: 6,
  },
  count: {
    backgroundColor: "#E8EDE7",
    minWidth: 21,
    paddingHorizontal: 5,
    lineHeight: 21,
    textAlign: "center",
    borderRadius: 10,
    overflow: "hidden",
    fontSize: 12,
  },
  card: {
    gap: 12,
    padding: 16,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#E4EAE3",
    borderRadius: 19,
    boxShadow: "0 2px 4px rgba(30,70,50,0.035)",
  },
  tile: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
  },
  shop: {
    fontFamily: f.title,
    fontSize: 17,
    color: c.ink,
    letterSpacing: -0.5,
  },
  badge: { paddingHorizontal: 9, paddingVertical: 6, gap: 4, borderRadius: 20 },
  warning: { backgroundColor: "#FFF1D9", padding: 13, alignItems: "center" },
});
