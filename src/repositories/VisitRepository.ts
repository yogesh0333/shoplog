import type { Database } from "../database/SQLiteDatabase";
import type { Visit, Summary } from "../models/Visit";
import { dayBounds } from "../utils/dates";

export class VisitRepository {
  constructor(private db: Database) {}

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
