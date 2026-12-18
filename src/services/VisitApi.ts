import type { VisitRepository } from "../repositories/VisitRepository";
import type { Visit } from "../models/Visit";
export type Send = (visit: Visit) => Promise<void>;

export function localStub(
  store: VisitRepository,
  available: () => boolean,
): Send {
  return async ({ id }) => {
    await new Promise((resolve) => setTimeout(resolve, 650));
    if (!available()) throw new Error("Stub unavailable");
    // Replaying after a crash between acceptance and local acknowledgement is safe.
    await store.acceptAtStub(id);
  };
}
