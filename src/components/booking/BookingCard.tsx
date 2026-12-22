import { format, parseISO } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Booking } from "@/types/booking";
import { canExtendBooking } from "@/lib/bookingHelpers";
import { displayTime, formatDuration } from "@/lib/time";
import { openDirections } from "@/lib/maps";
import { statusConfig } from "@/constants/bookingConstants";
import { RefundStatus, humanizeStatus } from "@/constants/statuses";
import {
  Ban,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Navigation,
  RefreshCw,
  TimerReset,
  Trash2,
  Car,
  Bike
} from "lucide-react";

const formatRupees = (n: number) =>
  `₹${Number(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

interface BookingCardProps {
  booking: Booking;
  showActions: boolean;
  cancelling: string | null;
  handleCancel: (id: string) => void;
  onReschedule: (booking: Booking) => void;
}

const BookingCard = ({
  booking,
  showActions,
  cancelling,
  handleCancel,
  onReschedule
}: BookingCardProps) => {
  const cfg = statusConfig[booking.computedStatus as keyof typeof statusConfig] ?? {
    label: humanizeStatus(booking.computedStatus),
    color: "bg-neutral-surface text-neutral border-neutral-border",
  };
  const cancelledBooking =
    booking.computedStatus === "cancelled" ||
    booking.status?.toLowerCase() === "cancelled";

  const refundMeta =
    booking.refundStatus === RefundStatus.pending
      ? {
          Icon: Clock,
          text: `Refund of ${formatRupees(booking.refundAmount ?? 0)} is being processed`,
          className: "bg-warning-surface text-warning border-warning-border",
        }
      : booking.refundStatus === RefundStatus.refunded
        ? {
            Icon: CheckCircle2,
            text: `${formatRupees(booking.refundAmount ?? 0)} refunded`,
            className: "bg-success-surface text-success border-success-border",
          }
        : booking.refundStatus == null
          ? {
              Icon: Ban,
              text: "No refund",
              className: "bg-neutral-surface text-neutral border-neutral-border",
            }
          : {
              Icon: Clock,
              text: humanizeStatus(booking.refundStatus),
              className: "bg-neutral-surface text-neutral border-neutral-border",
            };

  return (
    <div className="flex flex-col lg:flex-row lg:items-stretch lg:justify-between gap-3.5 lg:gap-5">
      {/* Main details column */}
      <div className="flex flex-col gap-2.5 min-w-0 flex-1">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <h3 className="font-display font-semibold text-foreground text-[17px] sm:text-[18px] leading-snug break-words">
              {booking.spaceTitle}
            </h3>

            <Badge variant="outline" className={`rounded-status px-2 py-0.5 text-xs font-medium ${cfg.color}`}>
              {cfg.label}
            </Badge>

            {!cancelledBooking && canExtendBooking(booking) && (
              booking.hasUsedFreeExtension ? (
                <Badge variant="outline" className="rounded-status px-2 py-0.5 bg-warning-surface text-warning border-warning-border text-xs font-medium">
                  Grace Used
                </Badge>
              ) : booking.computedStatus === "Completed" ? (
                <Badge variant="outline" className="rounded-status px-2 py-0.5 bg-info-surface text-info border-info-border text-xs font-medium">
                  Grace Unused
                </Badge>
              ) : (
                <Badge variant="outline" className="rounded-status px-2 py-0.5 bg-success-surface text-success border-success-border text-xs font-medium">
                  Grace Available
                </Badge>
              )
            )}
          </div>

          {booking.isCreatedByAdmin && (
            <Badge
              variant="outline"
              className="self-start shrink-0 rounded-status px-2 py-0.5 border-primary/40 bg-info-surface/60 text-primary text-xs font-medium whitespace-nowrap"
            >
              Created by admin
            </Badge>
          )}
        </div>

        {/* Address on its own line */}
        <p className="flex items-start gap-1.5 text-sm text-muted-foreground min-w-0">
          <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-muted-foreground" aria-hidden="true" />
          <span className="break-words leading-snug">
            {booking.spaceAddress}
          </span>
        </p>

        {/* Orderly metadata row / mobile 2-col grid (R14 rhythm) */}
        <dl className="grid grid-cols-2 sm:flex sm:flex-wrap gap-x-5 gap-y-2.5 pt-2.5 border-t border-border/70 text-[13px]">
          {booking.bookingDate && (
            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted-foreground">Date</dt>
              <dd className="flex items-center gap-1.5 text-foreground tabular-nums mt-0.5 whitespace-nowrap">
                <Calendar className="w-3.5 h-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span>
                  {format(parseISO(booking.bookingDate), "MMM d, yyyy")}
                </span>
              </dd>
            </div>
          )}

          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-muted-foreground">Time</dt>
            <dd className="flex items-center gap-1.5 text-foreground tabular-nums mt-0.5 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span>
                {displayTime(booking.startTime)} – {displayTime(booking.endTime)}
              </span>
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-[11px] font-medium text-muted-foreground">Duration</dt>
            <dd className="text-foreground tabular-nums mt-0.5 whitespace-nowrap">
              {formatDuration(booking.durationMinutes)}
            </dd>
          </div>

          {booking.vehicleType && (
            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted-foreground">Vehicle</dt>
              <dd className="flex items-center gap-1.5 text-foreground mt-0.5 min-w-0">
                {booking.vehicleType.toLowerCase() === "bike" ? (
                  <Bike className="w-3.5 h-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                ) : (
                  <Car className="w-3.5 h-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                )}
                <span className="capitalize break-words tabular-nums">
                  {booking.vehicleNumber || booking.vehicleType}
                </span>
              </dd>
            </div>
          )}

          {booking.slotLabel && (
            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted-foreground">Slot</dt>
              <dd className="text-foreground tabular-nums mt-0.5 break-words">
                {booking.slotLabel}
              </dd>
            </div>
          )}
        </dl>

        {/* Refund message (independent semantic line) */}
        {cancelledBooking && (
          <div className="pt-0.5">
            <Badge
              variant="outline"
              className={`gap-1.5 rounded-status px-2.5 py-1 text-xs font-medium whitespace-normal leading-snug ${refundMeta.className}`}
            >
              <refundMeta.Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{refundMeta.text}</span>
            </Badge>
          </div>
        )}
      </div>

      {/* Price & actions cluster */}
      <div className="flex flex-col gap-2.5 pt-3 border-t border-border/70 lg:pt-0 lg:border-t-0 lg:border-l lg:pl-5 lg:w-[236px] lg:shrink-0 lg:justify-between lg:items-end">
        <div className="flex items-baseline justify-between lg:flex-col lg:items-end gap-0.5">
          <span className="text-xs font-medium text-muted-foreground">Total</span>
          <span className="text-[20px] sm:text-[22px] font-bold text-foreground tabular-nums leading-tight">
            ₹{booking.totalPrice}
          </span>
        </div>

        {(
          booking.computedStatus === "active" ||
          booking.computedStatus === "upcoming"
        ) && (
          <div className="flex flex-wrap lg:justify-end gap-2 w-full">
            {(booking.computedStatus === "active" || booking.computedStatus === "upcoming") && (
              <Button
                variant="default"
                size="sm"
                className="gap-1.5 min-h-[44px] sm:min-h-[40px] px-3.5"
                onClick={() => openDirections(booking.spaceLat!, booking.spaceLng!)}
              >
                <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                Navigate
              </Button>
            )}

            {showActions && (
              <>
                {booking.durationMinutes < 1440 && booking.computedStatus === "upcoming" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 min-h-[44px] sm:min-h-[40px] px-3"
                    onClick={() => onReschedule(booking)}
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    Reschedule
                  </Button>
                )}

                {booking.computedStatus === "active" && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 min-h-[44px] sm:min-h-[40px] px-3"
                    onClick={() => onReschedule(booking)}
                  >
                    <TimerReset className="w-3.5 h-3.5" aria-hidden="true" />
                    Adjust Time
                  </Button>
                )}
              </>
            )}

            {showActions && !cancelledBooking && booking.computedStatus === "upcoming" && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 min-h-[44px] sm:min-h-[40px] px-3 border-danger-border text-danger hover:bg-danger-surface hover:text-danger hover:border-danger-border"
                disabled={cancelling === booking.id}
                onClick={() => handleCancel(booking.id)}
              >
                {cancelling === booking.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Cancel</span>
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingCard;