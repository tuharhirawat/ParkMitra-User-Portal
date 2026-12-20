export enum PayoutStatus {
  pending = "pending",
  onhold = "onhold",
  paid = "paid",
}

export enum RefundStatus {
  pending = "pending",
  refunded = "refunded",
}

export enum BookingTab {
  active = "active",
  history = "history",
}

export enum HistoryFilter {
  all = "all",
  completed = "completed",
  cancelled = "cancelled",
}

export enum RefundFilter {
  all = "all",
  pending = "pending",
  refunded = "refunded",
  none = "none",
}

export enum MyBookingsSort {
  created = "created",
  date = "date",
  amount = "amount",
  space = "space",
  vehicle = "vehicle",
  duration = "duration",
}

export enum SortDirection {
  asc = "asc",
  desc = "desc",
}

export function humanizeStatus(value: string | null | undefined): string {
  if (!value) return "Unknown";
  const cleaned = String(value).replace(/[_-]+/g, " ").trim();
  if (!cleaned) return "Unknown";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}
