import { Card, CardContent } from "@/components/ui/card";

export const SpaceListingCardSkeleton = () => (
  <Card className="rounded-card border-border bg-card">
    <CardContent className="p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="w-full sm:w-36 aspect-[4/3] sm:aspect-auto sm:h-28 rounded-media skeleton-shimmer shrink-0" />

        <div className="flex-1 space-y-3 py-1">
          <div className="h-5 w-48 max-w-full rounded-sm skeleton-shimmer" />
          <div className="h-4 w-3/4 rounded-sm skeleton-shimmer" />
          <div className="h-4 w-1/2 rounded-sm skeleton-shimmer" />
        </div>
      </div>
    </CardContent>
  </Card>
);

interface SpaceListingCardSkeletonListProps {
  count?: number;
}

export const SpaceListingCardSkeletonList = ({
  count = 3,
}: SpaceListingCardSkeletonListProps) => (
  <div className="space-y-4">
    {Array.from({ length: count }, (_, i) => (
      <SpaceListingCardSkeleton key={i} />
    ))}
  </div>
);