import { ComputedStatus } from "@/types/host";

export const HOST_SPACE_TAB_BOOKINGS_PAGE_SIZE = 10;

export const HOST_DASHBOARD_PAGE_SIZE = 10;

export const STATUS_TABS: { id: ComputedStatus; label: string; badgeClass: string }[] = [
  { id: "Active", label: "Active", badgeClass: "bg-success-surface text-success border-success-border" },
  { id: "Upcoming", label: "Upcoming", badgeClass: "bg-info-surface text-info border-info-border" },
  { id: "Completed", label: "Completed", badgeClass: "bg-neutral-surface text-neutral border-neutral-border" },
  { id: "Cancelled", label: "Cancelled", badgeClass: "bg-danger-surface text-danger border-danger-border" },
];