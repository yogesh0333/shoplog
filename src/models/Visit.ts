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
