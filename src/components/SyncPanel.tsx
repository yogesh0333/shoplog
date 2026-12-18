import { Modal, Pressable, Switch, Text, View } from "react-native";
import { CloudCheck, CloudOff, RefreshCw, X } from "lucide-react-native";
import { Action } from "../components/Action";
import { c, styles as s } from "../theme";
import type { Visits } from "../hooks/useVisits";

export function SyncPanel({
  visits,
  close,
}: {
  visits: Visits;
  close: () => void;
}) {
  const { online, queued, outage, simulateFailure, retry } = visits;
  const Status = online ? CloudCheck : CloudOff;
  return (
    <Modal
      transparent
      animationType="fade"
      onRequestClose={close}
      statusBarTranslucent
    >
      <View style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable
          accessibilityLabel="Dismiss"
          onPress={close}
          style={{ backgroundColor: "#041D1980", flex: 1 }}
        />
        <View
          style={{
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            backgroundColor: c.paper,
            padding: 22,
            gap: 16,
          }}
        >
          <View style={s.row}>
            <Status color={c.action} size={26} />
            <Text style={[s.heading, { fontSize: 23, flex: 1 }]}>
              Sync status
            </Text>
            <Pressable accessibilityLabel="Close" hitSlop={14} onPress={close}>
              <X color={c.ink} />
            </Pressable>
          </View>
          <Text style={s.label}>
            {queued === 0
              ? "All visits synced"
              : queued + " pending across all days"}
          </Text>
          <Text style={s.body}>
            {!online
              ? "You’re offline. Saved visits will sync when you reconnect."
              : outage
                ? "The demo endpoint is failing. Visits stay on this device and retry automatically."
                : "Visits are saved on this device first. The demo syncs to a local stub. No data leaves your phone."}
          </Text>
          <View
            style={[
              s.row,
              { borderTopWidth: 1, borderColor: c.line, paddingTop: 14 },
            ]}
          >
            <Text style={[s.label, { flex: 1 }]}>Simulate sync failure</Text>
            <Switch
              value={outage}
              accessibilityLabel="Simulate sync failure"
              onValueChange={simulateFailure}
              trackColor={{ true: c.action }}
            />
          </View>
        </View>
        <Action
          label="Retry now"
          icon={RefreshCw}
          disabled={!online || !queued}
          onPress={() => {
            retry();
            close();
          }}
        />
      </View>
    </Modal>
  );
}
