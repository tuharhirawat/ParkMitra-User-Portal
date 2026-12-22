import { Skeleton } from "@/components/ui/skeleton";

const ParkingCardSkeleton = () => {
  return (
    <div
      aria-hidden="true"
      className="bg-card border border-border rounded-card overflow-hidden h-full flex flex-col"
    >
      <Skeleton className="w-full aspect-[16/10] rounded-none shrink-0" />

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-2.5">
          <Skeleton className="h-5 w-3/5" />
          <Skeleton className="h-4 w-12 shrink-0" />
        </div>

        <div className="mt-2 flex items-start gap-1.5">
          <Skeleton className="h-3.5 w-3.5 rounded-sm shrink-0 mt-0.5" />
          <Skeleton className="h-4 w-4/5" />
        </div>

        <div className="mt-3 pb-4 flex flex-wrap gap-1.5">
          <Skeleton className="h-5 w-20 rounded-status" />
          <Skeleton className="h-5 w-14 rounded-status" />
          <Skeleton className="h-5 w-14 rounded-status" />
        </div>

        <div className="mt-auto pt-3 border-t border-border flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-1">
            <Skeleton className="h-6 w-14" />
            <Skeleton className="h-3.5 w-6" />
          </div>

          <Skeleton className="h-11 sm:h-9 w-24 rounded-control" />
        </div>
      </div>
    </div>
  );
};

export default ParkingCardSkeleton;