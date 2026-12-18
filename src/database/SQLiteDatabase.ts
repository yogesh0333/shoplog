// A small subset of expo-sqlite also exercised against Node's SQLite in tests.
type Param = string | number | null;
export interface Database {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, ...args: Param[]): Promise<unknown>;
  getAllAsync<T>(sql: string, ...args: Param[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, ...args: Param[]): Promise<T | null>;
}

export function initialize(db: Database) {
  return db.execAsync(`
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
