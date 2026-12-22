import type {
  HistoryFilter,
  MyBookingsSort,
  RefundFilter,
  RefundStatus,
  SortDirection,
} from "@/constants/statuses";
import type { VehicleType } from "@/enums/vehicleTypeEnum";

export type MySpaceBookingReview = {
  id: string;
  spaceId: string;
  rating: number;
  reviewText: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Booking = {
  id: string;
  spaceId: string;
  spaceTitle: string;
  spaceAddress: string;
  spaceCity: string;
  spaceLat?: number;
  spaceLng?: number;
  spaceTimezone: string;
  durationMinutes: number;
  totalPrice: number;
  status: string;
  computedStatus: string;
  bookingDate: string | null;
  startTime: string | null;
  endTime: string | null;
  createdAt: string;
  isCreatedByAdmin: boolean;
  vehicleType: string;
  vehicleId: string | null;
  vehicleNumber: string | null;
  slotId: string | null;
  slotLabel: string | null;
  hasUsedFreeExtension: boolean;
  freeExtensionMinutesUsed: number;
  refundAmount?: number | null;
  refundStatus?: RefundStatus | string | null;
}

export interface CancelPreview {
  canCancel: boolean;
  message: string | null;
  hoursBeforeStart: number;
  amountPaid: number;
  refundPercent: number;
  refundAmount: number;
}

export interface MyBookingsTabState {
  search: string;
  sortBy: MyBookingsSort;
  sortOrder: SortDirection;
  vehicleType: VehicleType | "";
  dateFrom: string;
  dateTo: string;
  historyFilter: HistoryFilter;
  refund: RefundFilter;
  page: number;
}

export type MyBookingsApiResponse = {
  items: Booking[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages?: number;
};

export interface RescheduleConfirmation {
  bookingId: string;
  paymentId?: string;
  extraMinutes: number;
  extraCost: number;
  newTotalPrice: number;
  canUseFreeExtension: boolean;
  pricePerHour: number;
  rescheduleDate: Date;
  rescheduleStartTime: string;
  rescheduleEndTime: string;
  isPaidExtension: boolean;
  freeMinutesApplied: number;
  nextFreeExtensionMinutesUsed: number;
  nextHasUsedFreeExtension: boolean;
  type: "extend" | "reschedule";
  parkingExtensionCost: number;
  serviceFee: number;
  gst: number;
  graceDiscount: number;
  graceApplied: boolean;
  applyGraceExtension: boolean;
  currentBookingPrice: number;
  baseTotalPayable: number;
  baseParkingExtensionCost: number;
  originalDate?: string | null;
  originalStartTime?: string | null;
  originalEndTime?: string | null;
}
