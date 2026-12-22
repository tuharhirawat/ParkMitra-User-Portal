const SpaceCardSkeleton = () => (
  <div
    aria-hidden="true"
    className="bg-card border border-border rounded-card p-4 h-full flex flex-col gap-3"
  >
    <div className="aspect-[16/10] rounded-media skeleton-shimmer shrink-0" />
    <div className="flex items-center gap-1.5">
      <div className="h-5 w-16 rounded-status skeleton-shimmer" />
      <div className="h-5 w-20 rounded-status skeleton-shimmer" />
    </div>
    <div className="space-y-1.5">
      <div className="h-4 w-3/4 rounded-control skeleton-shimmer" />
      <div className="h-3.5 w-1/2 rounded-control skeleton-shimmer" />
    </div>
    <div className="flex items-center justify-between gap-2">
      <div className="h-3.5 w-20 rounded skeleton-shimmer" />
      <div className="h-3.5 w-20 rounded skeleton-shimmer" />
    </div>
    <div className="mt-auto flex items-center justify-between gap-2 pt-3 border-t border-border">
      <div className="h-3.5 w-28 rounded skeleton-shimmer" />
      <div className="h-4 w-16 rounded skeleton-shimmer" />
    </div>
  </div>
);

export default SpaceCardSkeleton;