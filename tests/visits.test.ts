import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { VisitStore, type Visit } from "../src/store";
import { retryDelay, SyncQueue, type Send } from "../src/sync";

function connect(path = ":memory:") {
  const db = new DatabaseSync(path);
  const store = new VisitStore({
    async execAsync(sql) {
      db.exec(sql);
    },
    async runAsync(sql, ...args) {
      return db.prepare(sql).run(...args);
    },
    async getFirstAsync<T>(sql: string, ...args: (string | number | null)[]) {
      return (db.prepare(sql).get(...args) as T | undefined) ?? null;
    },
    async getAllAsync<T>(sql: string, ...args: (string | number | null)[]) {
      return db.prepare(sql).all(...args) as T[];
    },
  });
  return { db, store };
}
const noon = new Date(2026, 6, 10, 12);
const visit: Visit = {
  id: "one",
  shop: "Nina's Market",
  note: "Café beans",
  outcome: "Follow-up",
  createdAt: noon.getTime(),
  photo: "data:image/jpeg;base64,abc",
};
function worker(store: VisitStore, send: Send, online = () => true) {
  return new SyncQueue(
    store,
    send,
    online,
    () => {},
    () => assert.fail("storage error"),
  );
}

test("an offline save survives a restart, and a lost acknowledgement is safe to replay", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "shoplog-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const file = join(dir, "visits.db");
  const first = connect(file);
  await first.store.init();
  await first.store.save(visit);
  let calls = 0;
  await worker(
    first.store,
    async () => {
      calls++;
    },
    () => false,
  ).wake();
  assert.equal(calls, 0);
  first.db.close();

  const { db, store } = connect(file);
  await store.init();
  assert.equal((await store.today(noon))[0].syncedAt, null);
  assert.equal(await store.photo(visit.id), visit.photo);
  await store.acceptAtStub(visit.id); // simulate a lost response
  const q = worker(store, async (payload) => {
    calls++;
    assert.deepEqual(payload, visit);
    await store.acceptAtStub(payload.id);
  });
  await q.wake();
  await q.wake(true);
  assert.equal(calls, 1);
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM stub_receipts").get()?.n,
    1,
  );
  assert.ok((await store.today(noon))[0].syncedAt);
  db.close();
});

test("a failed row backs off without blocking the next visit, then retries automatically", async (t) => {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: noon.getTime() });
  const { store, db } = connect();
  await store.init();
  await store.save(visit);
  await store.save({ ...visit, id: "two" });
  const sent: string[] = [];
  const q = worker(store, async (v) => {
    sent.push(v.id);
    if (sent.length === 1) throw new Error("no signal");
  });
  await q.wake();
  assert.deepEqual(sent, ["one", "two"]);
  assert.deepEqual(
    { ...(await store.queueInfo()) },
    { count: 1, next: noon.getTime() + 5000 },
  );
  t.mock.timers.tick(4999);
  assert.equal(sent.length, 2);
  t.mock.timers.tick(1);
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.deepEqual(sent, ["one", "two", "one"]);
  assert.equal((await store.queueInfo()).count, 0);
  assert.equal(retryDelay(1), 10000);
  assert.equal(retryDelay(30), 300000);
  db.close();
});

test("today uses local midnights and newest first, while sync includes older days", async () => {
  const { store, db } = connect();
  await store.init();
  const midnight = new Date(2026, 6, 10).getTime();
  await store.save({ ...visit, id: "before", createdAt: midnight - 1 });
  await store.save({ ...visit, id: "start", createdAt: midnight });
  await store.save(visit);
  await store.save({
    ...visit,
    id: "after",
    createdAt: new Date(2026, 6, 11).getTime(),
  });
  assert.deepEqual(
    (await store.today(noon)).map((row) => row.id),
    ["one", "start"],
  );
  await worker(store, async () => {}).wake();
  assert.equal((await store.queueInfo()).count, 0);
  db.close();
});

test("overlapping wakes and a new save while sending never double-send", async () => {
  const { store, db } = connect();
  await store.init();
  await store.save(visit);
  const sent: string[] = [];
  const q = worker(store, async (v) => {
    sent.push(v.id);
    if (v.id === "one") {
      await store.save({ ...visit, id: "two" });
      await q.wake();
    }
  });
  await Promise.all([q.wake(), q.wake(true), q.wake()]);
  assert.deepEqual(sent, ["one", "two"]);
  db.close();
});

test("a manual retry after relaunch can skip the saved backoff", async () => {
  const { store, db } = connect();
  await store.init();
  await store.save(visit);
  const failed = worker(store, async () => {
    throw new Error("offline");
  });
  await failed.wake();
  failed.stop();
  assert.equal((await store.today(noon))[0].attempts, 1);
  let calls = 0;
  const resumed = worker(store, async () => {
    calls++;
  });
  await resumed.wake();
  assert.equal(calls, 0);
  await resumed.wake(true);
  assert.equal(calls, 1);
  assert.equal((await store.queueInfo()).count, 0);
  db.close();
});
