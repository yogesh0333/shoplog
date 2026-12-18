import NetInfo from "@react-native-community/netinfo";
import { AppState } from "react-native";
export function watchConnectivity(
  onChange: (online: boolean) => void,
  onActive: (active: boolean) => void,
) {
  const unsubscribe = NetInfo.addEventListener((state) => {
    onChange(state.isConnected === true && state.isInternetReachable !== false);
  });
  const listener = AppState.addEventListener("change", (state) => {
    onActive(state === "active");
    if (state === "active") void NetInfo.refresh().catch(() => onChange(false));
  });
  return () => {
    unsubscribe();
    listener.remove();
  };
}
