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
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
        <div className="flex items-center gap-3 flex-wrap min-w-0">
          <h3 className="font-display font-bold text-foreground text-lg break-words">
            {booking.spaceTitle}
          </h3>

          <Badge variant="outline" className={cfg.color}>
            {cfg.label}
          </Badge>

          {!cancelledBooking && canExtendBooking(booking) && (
            booking.hasUsedFreeExtension ? (
              <Badge variant="outline" className="bg-warning-surface text-warning border-warning-border text-xs">
                Grace Used
              </Badge>
            ) : booking.computedStatus === "Completed" ? (
              <Badge variant="outline" className="bg-info-surface text-info border-info-border text-xs">
                Grace Unused
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-success-surface text-success border-success-border text-xs">
                Grace Available
              </Badge>
            )
          )}
        </div>

        {booking.isCreatedByAdmin && (
          <Badge
            variant="outline"
            className="
              self-start
              shrink-0
              border-primary/40
              text-primary
              text-xs
              whitespace-nowrap
            "
          >
            Created by admin
          </Badge>
        )}
      </div>

      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1 min-w-0">
          <MapPin className="w-4 h-4 shrink-0" />
          <span className="break-words">
            {booking.spaceAddress}
          </span>
        </span>

        {booking.bookingDate && (
          <span className="flex items-center gap-1 whitespace-nowrap">
            <Calendar className="w-4 h-4 shrink-0" />
            {format(
              parseISO(booking.bookingDate),
              "MMM d, yyyy"
            )}
          </span>
        )}

        <span className="flex items-center gap-1 whitespace-nowrap">
          <Clock className="w-4 h-4 shrink-0" />
          {displayTime(booking.startTime)} –{" "}
          {displayTime(booking.endTime)}
        </span>

        <span className="flex items-center gap-1 whitespace-nowrap">
          <Clock className="w-4 h-4 shrink-0" />
          {formatDuration(booking.durationMinutes)}
        </span>
      </div>

      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        {booking.vehicleType && (
          <span className="flex items-center gap-1">
            {booking.vehicleType.toLowerCase() === "bike" ? (
              <Bike className="w-4 h-4 shrink-0" />
            ) : (
              <Car className="w-4 h-4 shrink-0" />
            )}

            <span className="capitalize">
              {booking.vehicleNumber || booking.vehicleType}
            </span>
          </span>
        )}

        {booking.slotLabel && (
          <span className="flex items-center gap-1">
            {booking.slotLabel}
          </span>
        )}
      </div>

      {cancelledBooking && (
        <div>
          <Badge variant="outline" className={`gap-1.5 ${refundMeta.className}`}>
            <refundMeta.Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{refundMeta.text}</span>
          </Badge>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-lg font-bold text-foreground mr-auto">
          ₹{booking.totalPrice}
        </span>

        {(booking.computedStatus === "active" || booking.computedStatus === "upcoming") && (
          <Button
            variant="outline"
            size="sm"
            className="gap-1"
            onClick={() => openDirections(booking.spaceLat!, booking.spaceLng!)}
          >
            <Navigation className="w-3.5 h-3.5" />
            Navigate
          </Button>
        )}

        {showActions && (
          <>
            {booking.durationMinutes < 1440 && booking.computedStatus === "upcoming" && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1"
                onClick={() => onReschedule(booking)}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reschedule
              </Button>
            )}

            {booking.computedStatus === "active" && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1"
                onClick={() => onReschedule(booking)}
              >
                <TimerReset className="w-3.5 h-3.5" />
                Adjust Time
              </Button>
            )}
          </>
        )}

        {showActions && !cancelledBooking && booking.computedStatus === "upcoming" && (
          <Button
            variant="destructive"
            size="sm"
            disabled={cancelling === booking.id}
            onClick={() => handleCancel(booking.id)}
          >
            {cancelling === booking.id ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
            <span className="ml-1">Cancel</span>
          </Button>
        )}
      </div>
    </div>
  );
};

export default BookingCard;