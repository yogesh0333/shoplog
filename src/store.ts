export const outcomes = [
  "Order placed",
  "Follow-up",
  "No order",
  "Shop closed",
] as const;
export type Outcome = (typeof outcomes)[number];

export type Visit = {
  id: string;
  shop: string;
  outcome: Outcome;
  note: string;
  createdAt: number;
  photo: string | null;
};
export type Summary = Omit<Visit, "photo"> & {
  hasPhoto: number;
  syncedAt: number | null;
  attempts: number;
};

// A small subset of expo-sqlite also exercised against Node's SQLite in tests.
type Param = string | number | null;
export interface Database {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, ...args: Param[]): Promise<unknown>;
  getAllAsync<T>(sql: string, ...args: Param[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, ...args: Param[]): Promise<T | null>;
}

export function dayBounds(now: Date) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return [start.getTime(), end.getTime()] as const;
}

export class VisitStore {
  constructor(private db: Database) {}

  init() {
    return this.db.execAsync(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = FULL;
      CREATE TABLE IF NOT EXISTS visits (
        id TEXT PRIMARY KEY NOT NULL,
        shop TEXT NOT NULL,
        outcome TEXT NOT NULL,
        note TEXT NOT NULL,
        createdAt INTEGER NOT NULL,
        photo TEXT,
        syncedAt INTEGER,
        attempts INTEGER NOT NULL DEFAULT 0,
        retryAt INTEGER NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS by_day ON visits(createdAt);
      CREATE INDEX IF NOT EXISTS queue ON visits(retryAt) WHERE syncedAt IS NULL;
      CREATE TABLE IF NOT EXISTS stub_receipts (id TEXT PRIMARY KEY NOT NULL);
    `);
  }

  // The photo and pending status commit in the same statement as the visit.
  save(v: Visit) {
    return this.db.runAsync(
      "INSERT INTO visits (id, shop, outcome, note, createdAt, photo) VALUES (?,?,?,?,?,?)",
      v.id,
      v.shop,
      v.outcome,
      v.note,
      v.createdAt,
      v.photo,
    );
  }

  today(now: Date) {
    return this.db.getAllAsync<Summary>(
      `SELECT id, shop, outcome, note, createdAt, syncedAt, attempts,
              photo IS NOT NULL AS hasPhoto
       FROM visits WHERE createdAt >= ? AND createdAt < ?
       ORDER BY createdAt DESC, rowid DESC`,
      ...dayBounds(now),
    );
  }

  async photo(id: string) {
    const row = await this.db.getFirstAsync<{ photo: string | null }>(
      "SELECT photo FROM visits WHERE id = ?",
      id,
    );
    return row?.photo ?? null;
  }

  async queueInfo() {
    const row = await this.db.getFirstAsync<{
      count: number;
      next: number | null;
    }>(
      "SELECT count(*) AS count, min(retryAt) AS next FROM visits WHERE syncedAt IS NULL",
    );
    if (!row) throw new Error("Could not read queue");
    return row;
  }

  // Only load one photo at a time, even after several days offline.
  due(now: number) {
    return this.db.getFirstAsync<Visit & { attempts: number }>(
      `SELECT id, shop, outcome, note, createdAt, photo, attempts FROM visits
       WHERE syncedAt IS NULL AND retryAt <= ? ORDER BY createdAt, rowid LIMIT 1`,
      now,
    );
  }

  defer(id: string, retryAt: number) {
    return this.db.runAsync(
      "UPDATE visits SET attempts = attempts + 1, retryAt = ? WHERE id = ?",
      retryAt,
      id,
    );
  }

  retryNow() {
    return this.db.runAsync(
      "UPDATE visits SET retryAt = 0 WHERE syncedAt IS NULL",
    );
  }

  acknowledge(id: string, now: number) {
    return this.db.runAsync(
      "UPDATE visits SET syncedAt = ? WHERE id = ?",
      now,
      id,
    );
  }

  acceptAtStub(id: string) {
    return this.db.runAsync(
      "INSERT OR IGNORE INTO stub_receipts (id) VALUES (?)",
      id,
    );
  }
}
