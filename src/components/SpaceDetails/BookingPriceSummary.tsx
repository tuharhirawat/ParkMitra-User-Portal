import { Skeleton } from "@/components/ui/skeleton";
import { formatDuration } from "@/lib/time";
import type { BookingPricePreview } from "@/types/hostPayout";

const formatRupees = (n: number) =>
  `₹${Number(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

type Props = {
  hasDate: boolean;
  isFullDay: boolean;
  preview: BookingPricePreview | null;
  isLoading: boolean;
  hasError: boolean;
};

const BookingPriceSummary = ({
  hasDate,
  isFullDay,
  preview,
  isLoading,
  hasError,
}: Props) => {
  if (!hasDate) {
    return (
      <div className="border-t border-border pt-4">
        <p className="text-sm text-muted-foreground text-center">
          Select a date to view price
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="border-t border-border pt-4 space-y-2.5" aria-busy="true">
        <div className="flex justify-between">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="flex justify-between pt-2 border-t border-border">
          <Skeleton className="h-5 w-14" />
          <Skeleton className="h-5 w-20" />
        </div>
      </div>
    );
  }

  if (hasError || !preview) {
    return (
      <div className="border-t border-border pt-4" role="alert">
        <p className="text-sm font-medium text-destructive text-center">
          Price unavailable
        </p>
      </div>
    );
  }

  const baseLabel = isFullDay
    ? "Full day parking"
    : `Parking (${formatDuration(preview.durationMinutes)})`;

  return (
    <div className="border-t border-border pt-4 space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{baseLabel}</span>
        <span className="text-foreground font-medium tabular-nums">
          {formatRupees(preview.basePrice)}
        </span>
      </div>

      {preview.serviceFee > 0 && (
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Service fee</span>
          <span className="text-foreground font-medium tabular-nums">
            {formatRupees(preview.serviceFee)}
          </span>
        </div>
      )}

      {preview.gst > 0 && (
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">GST</span>
          <span className="text-foreground font-medium tabular-nums">
            {formatRupees(preview.gst)}
          </span>
        </div>
      )}

      <div className="flex justify-between font-bold text-foreground pt-2 border-t border-border">
        <span>Total</span>
        <span className="tabular-nums">{formatRupees(preview.totalPayable)}</span>
      </div>
    </div>
  );
};

export default BookingPriceSummary;