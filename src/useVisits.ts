import NetInfo from "@react-native-community/netinfo";
import { AppState } from "react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { randomUUID } from "expo-crypto";
import { dayBounds, VisitStore, type Summary, type Visit } from "./store";
import { localStub, SyncQueue } from "./sync";

export function useVisits() {
  const db = useSQLiteContext();
  const store = useMemo(() => new VisitStore(db), [db]);
  const [rows, setRows] = useState<Summary[] | null>(null);
  const [today, setToday] = useState(new Date());
  const [queued, setQueued] = useState(0);
  const [error, setError] = useState(false);
  const [online, setOnline] = useState<boolean | null>(null);
  const [outage, setOutage] = useState(false);
  const failure = useRef(false);
  const queue = useRef<SyncQueue | null>(null);
  const revision = useRef(0);

  const refresh = useCallback(async () => {
    const version = ++revision.current;
    const now = new Date();
    try {
      const [list, info] = await Promise.all([
        store.today(now),
        store.queueInfo(),
      ]);
      if (version !== revision.current) return;
      setRows(list);
      setToday(now);
      setQueued(info.count);
      setError(false);
    } catch {
      if (version === revision.current) setError(true);
    }
  }, [store]);

  useEffect(() => {
    let active = AppState.currentState !== "background";
    let connected = false;
    const worker = new SyncQueue(
      store,
      localStub(store, () => connected && !failure.current),
      () => active && connected,
      refresh,
      () => setError(true),
    );
    queue.current = worker;
    void refresh();
    const unsubscribe = NetInfo.addEventListener((state) => {
      const previous = connected;
      connected =
        state.isConnected === true && state.isInternetReachable !== false;
      setOnline(connected);
      if (!connected) worker.stop();
      else if (!previous) void worker.wake();
    });
    const listener = AppState.addEventListener("change", (state) => {
      active = state === "active";
      if (active) {
        void refresh();
        void NetInfo.refresh().catch(() => setOnline(null));
        void worker.wake();
      } else worker.stop();
    });
    return () => {
      active = false;
      worker.stop();
      unsubscribe();
      listener.remove();
    };
  }, [store, refresh]);

  useEffect(() => {
    const timer = setTimeout(
      refresh,
      Math.max(0, dayBounds(today)[1] - Date.now() + 50),
    );
    return () => clearTimeout(timer);
  }, [today, refresh]);

  async function save(
    fields: Pick<Visit, "shop" | "outcome" | "note" | "photo">,
  ) {
    await store.save({ ...fields, id: randomUUID(), createdAt: Date.now() });
    void refresh();
    void queue.current?.wake();
  }

  function simulateFailure(value: boolean) {
    failure.current = value;
    setOutage(value);
    if (!value) void queue.current?.wake(true);
  }

  function retry() {
    void refresh();
    void queue.current?.wake(true);
  }

  return {
    store,
    rows,
    today,
    queued,
    online,
    error,
    outage,
    simulateFailure,
    save,
    retry,
  };
}
export type Visits = ReturnType<typeof useVisits>;
