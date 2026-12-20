import type { PayoutStatus } from "@/constants/statuses";

export type PayoutSettlementStatus = PayoutStatus | string;

export interface HostPayoutAccount {
  hasAccount: boolean;
  accountHolder: string | null;
  accountNumberMasked: string | null;
  ifsc: string | null;
  upiId: string | null;
  panMasked: string | null;
  updatedAt: string | null;
}

export interface UpsertHostPayoutAccountRequest {
  accountHolder: string;
  accountNumber?: string;
  ifsc: string;
  upiId?: string;
  pan?: string;
}

export interface HostPayoutSummary {
  hasPayoutAccount: boolean;
  readyAmount: number;
  upcomingAmount: number;
  inPayoutAmount: number;
  paidTotal: number;
  lastPaidAt: string | null;
  settlementDelayDays: number;
  supportEmail: string | null;
}

export interface HostPayoutSettlement {
  id: string;
  reference: string;
  status: PayoutSettlementStatus;
  linesCount: number;
  baseTotal: number;
  commissionTotal: number;
  payoutTotal: number;
  throughDate: string;
  createdAt: string;
  paidAt: string | null;
  paymentMethod: string | null;
  paymentReference: string | null;
}

export interface HostPayoutSettlementItem {
  bookingReference: string;
  bookingDate: string;
  spaceTitle: string;
  paymentType: "booking" | "reschedule";
  basePrice: number;
  hostCommission: number;
  hostPayout: number;
}

export interface BookingPricePreview {
  durationMinutes: number;
  basePrice: number;
  serviceFee: number;
  gst: number;
  totalPayable: number;
}
