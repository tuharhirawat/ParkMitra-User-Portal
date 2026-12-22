import { useState, lazy, Suspense } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useSpaceReviewSummary } from "@/hooks/useSpaceReviewSummary";
import { SpaceReviewSummary } from "@/types/host";

const SpaceReviewersModal = lazy(
  () => import("../SpaceReviewersModal")
);

interface HostSpaceOverviewReviewsTabProps {
  spaceId: string;
}

interface RatingBarProps {
  label: string;
  count: number;
  total: number;
}

interface MetricProps {
  label: string;
  value: string | number;
}

const HostSpaceOverviewReviewsTab = ({ spaceId }: HostSpaceOverviewReviewsTabProps) => {
  const { space, loading } = useSpaceReviewSummary(spaceId);
  const [selectedSpace, setSelectedSpace] = useState<string | null>(null);

  const handleOpenReviews = (spaceId: string) => {
    setSelectedSpace(spaceId);
  };

  const handleCloseModal = () => {
    setSelectedSpace(null);
  };

  if (loading) {
    return (
      <div className="bg-card border border-border rounded-card py-10 text-center text-sm text-muted-foreground">
        Loading reviews...
      </div>
    );
  }

  if (!space) {
    return (
      <div className="bg-card border border-border rounded-card py-10 text-center text-sm text-muted-foreground">
        No reviews yet.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <SpaceReviewCard
        space={space}
        onFeedbackClick={handleOpenReviews}
      />

      <Dialog
        open={!!selectedSpace}
        onOpenChange={handleCloseModal}
      >
        <DialogContent className="w-[calc(100vw-2rem)] sm:max-w-2xl lg:max-w-3xl max-h-[85vh] overflow-hidden rounded-dialog p-0">
          <DialogTitle className="sr-only">Customer Reviews</DialogTitle>
          <Suspense
            fallback={
              <div className="p-8 text-center text-sm text-muted-foreground">
                Loading feedback...
              </div>
            }
          >
            {selectedSpace && (
              <SpaceReviewersModal
                spaceId={selectedSpace}
              />
            )}
          </Suspense>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const SpaceReviewCard = ({ space, onFeedbackClick }: {
  space: SpaceReviewSummary; onFeedbackClick: (id: string) => void;
}) => {
  const lowRatings = space.oneStar + space.twoStar;
  const positiveRatio = space.reviewCount > 0
    ? `${Math.round(
      ((space.reviewCount - lowRatings) / space.reviewCount) * 100
    )}%`
    : "—";

  const metrics = [
    { label: "5★ Reviews", value: space.fiveStar },
    { label: "Low Ratings", value: lowRatings },
    { label: "Positive Ratio", value: positiveRatio },
  ];

  const ratings = [
    { label: "5★", count: space.fiveStar },
    { label: "4★", count: space.fourStar },
    { label: "3★", count: space.threeStar },
    { label: "2★", count: space.twoStar },
    { label: "1★", count: space.oneStar },
  ];

  return (
    <div className="rounded-card border border-border bg-card p-4 sm:p-6 space-y-5">
      <div>
        <h3 className="font-display text-lg sm:text-xl font-semibold text-foreground break-words">
          {space.title}
        </h3>

        <p className="text-sm text-muted-foreground tabular-nums mt-0.5">
          {space.reviewCount} customer reviews
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {metrics.map((metric) => (
          <Metric
            key={metric.label}
            label={metric.label}
            value={metric.value}
          />
        ))}
      </div>

      <div className="space-y-3 pt-2 border-t border-border">
        {ratings.map((rating) => (
          <RatingBar
            key={rating.label}
            label={rating.label}
            count={rating.count}
            total={space.reviewCount}
          />
        ))}
      </div>

      <div className="pt-2 border-t border-border">
        <Button
          type="button"
          variant="outline"
          className="min-h-[44px] sm:min-h-[40px]"
          onClick={() => onFeedbackClick(space.spaceId)}
        >
          Customer Feedback
        </Button>
      </div>
    </div>
  );
};

const Metric = ({ label, value }: MetricProps) => {
  return (
    <div className="rounded-control bg-muted/50 border border-border/70 p-4">
      <p className="text-xs font-medium text-muted-foreground">
        {label}
      </p>

      <p className="text-xl font-semibold text-foreground tabular-nums mt-1">
        {value}
      </p>
    </div>
  );
};

const RatingBar = ({ label, count, total }: RatingBarProps) => {
  const width = total > 0
    ? (count / total) * 100
    : 0;

  return (
    <div>
      <div className="mb-1 flex justify-between text-sm tabular-nums">
        <span className="text-foreground font-medium">{label}</span>
        <span className="text-muted-foreground">{count}</span>
      </div>

      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          style={{ width: `${width}%` }}
          className="h-2 rounded-full bg-primary transition-[width] [transition-duration:220ms] ease-oxford"
        />
      </div>
    </div>
  );
};

export default HostSpaceOverviewReviewsTab;