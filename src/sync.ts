import type { Visit, VisitStore } from "./store";

export const retryDelay = (failures: number) =>
  Math.min(5000 * 2 ** failures, 5 * 60_000);

export type Send = (visit: Visit) => Promise<void>;

export function localStub(store: VisitStore, available: () => boolean): Send {
  return async ({ id }) => {
    await new Promise((resolve) => setTimeout(resolve, 650));
    if (!available()) throw new Error("Stub unavailable");
    // Replaying after a crash between acceptance and local acknowledgement is safe.
    await store.acceptAtStub(id);
  };
}

export class SyncQueue {
  private running = false;
  private requested = false;
  private force = false;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(
    private store: VisitStore,
    private send: Send,
    private canRun: () => boolean,
    private changed: () => void,
    private onError: () => void,
  ) {}

  stop() {
    clearTimeout(this.timer);
    this.requested = false;
  }

  // Coalesce saves, connectivity events and manual retries into one worker.
  async wake(force = false) {
    clearTimeout(this.timer);
    if (!this.canRun()) return;
    this.requested = true;
    this.force ||= force;
    if (this.running) return;
    this.running = true;
    try {
      while (this.requested && this.canRun()) {
        this.requested = false;
        if (this.force) {
          this.force = false;
          await this.store.retryNow();
        }
        await this.drain();
        const { next } = await this.store.queueInfo();
        if (!this.requested && this.canRun() && next !== null) {
          this.timer = setTimeout(
            () => this.wake(),
            Math.max(0, next - Date.now()),
          );
        }
      }
    } catch {
      // A database error must not turn into a successful upload.
      this.onError();
      if (this.canRun()) this.timer = setTimeout(() => this.wake(), 5000);
    } finally {
      this.running = false;
    }
  }

  private async drain() {
    while (this.canRun()) {
      const row = await this.store.due(Date.now());
      if (!row || !this.canRun()) return;
      const { attempts, ...visit } = row;
      try {
        await this.send(visit);
      } catch {
        await this.store.defer(row.id, Date.now() + retryDelay(attempts));
        this.changed();
        continue;
      }
      await this.store.acknowledge(row.id, Date.now());
      this.changed();
    }
  }
}
