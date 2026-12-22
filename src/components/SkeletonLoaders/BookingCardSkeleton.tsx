const BookingCardSkeleton = () => (
  <div
    aria-hidden="true"
    className="bg-card border border-border rounded-card p-4 sm:p-5 card-shadow flex flex-col lg:flex-row lg:items-stretch lg:justify-between gap-3.5 lg:gap-5"
  >
    <div className="flex flex-col gap-2.5 min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        <div className="h-5 w-48 rounded-control skeleton-shimmer" />
        <div className="h-5 w-20 rounded-status skeleton-shimmer" />
      </div>

      <div className="h-4 w-3/4 max-w-sm rounded-control skeleton-shimmer" />

      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-x-5 gap-y-2.5 pt-2.5 border-t border-border/70">
        <div className="space-y-1">
          <div className="h-3 w-10 rounded skeleton-shimmer" />
          <div className="h-4 w-24 rounded-control skeleton-shimmer" />
        </div>
        <div className="space-y-1">
          <div className="h-3 w-10 rounded skeleton-shimmer" />
          <div className="h-4 w-32 rounded-control skeleton-shimmer" />
        </div>
        <div className="space-y-1">
          <div className="h-3 w-14 rounded skeleton-shimmer" />
          <div className="h-4 w-16 rounded-control skeleton-shimmer" />
        </div>
        <div className="space-y-1">
          <div className="h-3 w-12 rounded skeleton-shimmer" />
          <div className="h-4 w-24 rounded-control skeleton-shimmer" />
        </div>
      </div>
    </div>

    <div className="flex flex-col gap-2.5 pt-3 border-t border-border/70 lg:pt-0 lg:border-t-0 lg:border-l lg:pl-5 lg:w-[236px] lg:shrink-0 lg:justify-between lg:items-end">
      <div className="flex items-baseline justify-between lg:flex-col lg:items-end gap-1">
        <div className="h-3 w-10 rounded skeleton-shimmer" />
        <div className="h-7 w-20 rounded-control skeleton-shimmer" />
      </div>

      <div className="flex flex-wrap lg:justify-end gap-2">
        <div className="h-10 w-24 rounded-control skeleton-shimmer" />
        <div className="h-10 w-24 rounded-control skeleton-shimmer" />
      </div>
    </div>
  </div>
);

export default BookingCardSkeleton;