export const FREE_EXTENSION_MINUTES = 10;

export const MAX_DAY_MINUTES = (23 * 60) + 59;

export const BOOKINGS_PAGE_DATA_SIZE = 10;

export const statusConfig = {
  upcoming: {
    label: "Upcoming",
    color: "bg-info-surface text-info border-info-border",
  },

  active: {
    label: "Currently Parked",
    color: "bg-success-surface text-success border-success-border",
  },

  completed: {
    label: "Completed",
    color: "bg-neutral-surface text-neutral border-neutral-border",
  },

  cancelled: {
    label: "Cancelled",
    color: "bg-danger-surface text-danger border-danger-border",
  },
} as const;