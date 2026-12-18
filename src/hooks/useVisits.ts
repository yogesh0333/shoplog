import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSQLiteContext } from "expo-sqlite";
import { randomUUID } from "expo-crypto";
import { VisitRepository } from "../repositories/VisitRepository";
import type { Summary, Visit } from "../models/Visit";
import { dayBounds } from "../utils/dates";
import { AppState } from "react-native";
import { watchConnectivity } from "../services/ConnectivityService";
import { localStub } from "../services/VisitApi";
import { SyncQueue } from "../services/SyncService";

export function useVisits() {
  const db = useSQLiteContext();
  const store = useMemo(() => new VisitRepository(db), [db]);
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
    const unsubscribe = watchConnectivity(
      (online) => {
        const previous = connected;
        connected = online;
        setOnline(online);
        if (!online) worker.stop();
        else if (!previous) void worker.wake();
      },
      (foreground) => {
        active = foreground;
        if (active) {
          void refresh();
          void worker.wake();
        } else worker.stop();
      },
    );
    return () => {
      active = false;
      worker.stop();
      unsubscribe();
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

  const loadPhoto = useCallback((id: string) => store.photo(id), [store]);
  return {
    loadPhoto,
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
