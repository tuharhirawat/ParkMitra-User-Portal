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
        <div className="flex justify-between pt-2.5 border-t border-border">
          <Skeleton className="h-5 w-14" />
          <Skeleton className="h-6 w-20" />
        </div>
      </div>
    );
  }

  if (hasError || !preview) {
    return (
      <div className="border-t border-border pt-4" role="alert">
        <p className="text-sm font-medium text-danger text-center">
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
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-muted-foreground">{baseLabel}</span>
        <span className="text-foreground font-medium tabular-nums text-right">
          {formatRupees(preview.basePrice)}
        </span>
      </div>

      {preview.serviceFee > 0 && (
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="text-muted-foreground">Service fee</span>
          <span className="text-foreground font-medium tabular-nums text-right">
            {formatRupees(preview.serviceFee)}
          </span>
        </div>
      )}

      {preview.gst > 0 && (
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="text-muted-foreground">GST</span>
          <span className="text-foreground font-medium tabular-nums text-right">
            {formatRupees(preview.gst)}
          </span>
        </div>
      )}

      <div className="pt-2.5 mt-1 border-t border-border">
        <div className="flex items-baseline justify-between gap-2 rounded-control bg-accent/55 dark:bg-accent/40 px-3 py-2.5">
          <span className="text-sm font-semibold text-foreground">Total</span>
          <span className="text-[20px] font-semibold tracking-tight text-foreground tabular-nums leading-none text-right">
            {formatRupees(preview.totalPayable)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default BookingPriceSummary;