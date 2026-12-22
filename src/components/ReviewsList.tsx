import { Star, Loader2, MessageSquare } from "lucide-react";
import { format } from "date-fns";
import { useReviews } from "@/hooks/useReviews";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type ReviewItem = {
  id: string;
  full_name?: string | null;
  rating: number;
  created_at: string;
  updated_at: string;
  review_text?: string | null;
};

const ReviewRow = ({ review: r }: { review: ReviewItem }) => (
  <article className="py-4 first:pt-0 last:pb-0 space-y-2.5">
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div
          aria-hidden="true"
          className="w-8 h-8 rounded-full bg-accent text-accent-foreground flex items-center justify-center font-semibold text-xs shrink-0"
        >
          {r?.full_name?.charAt(0) || "U"}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground truncate">
            {r?.full_name || "Anonymous User"}
          </p>
          <div
            className="flex items-center gap-0.5 mt-0.5"
            aria-label={`Rated ${r.rating} out of 5`}
          >
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                aria-hidden="true"
                className={`w-3.5 h-3.5 ${
                  i <= r.rating
                    ? "text-brass-readable fill-brass-decorative"
                    : "text-muted-foreground/25"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
      <span className="text-xs text-muted-foreground tabular-nums shrink-0 pt-0.5">
        {format(new Date(r.created_at), "MMM d, yyyy")}
        {r.updated_at !== r.created_at && (
          <span className="ml-2 text-[11px]">Edited</span>
        )}
      </span>
    </div>
    {r.review_text?.trim() && (
      <p className="text-sm text-foreground leading-relaxed pl-11 break-words">
        {r.review_text}
      </p>
    )}
  </article>
);

const ReviewsList = ({ spaceId }: { spaceId: string }) => {
  const [openAllReviews, setOpenAllReviews] = useState(false);
  const { reviews, loading } = useReviews(spaceId);
  const {
    reviews: allReviews,
    loading: loadingAll,
    hasMore,
    loadMore,
  } = useReviews(spaceId, 10, openAllReviews);

  if (loading && reviews.length === 0) {
    return (
      <div className="flex justify-center py-8" role="status" aria-label="Loading reviews">
        <Loader2 className="w-5 h-5 animate-spin motion-reduce:animate-none text-primary" aria-hidden="true" />
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8 px-4 text-center bg-muted/40 rounded-card border border-dashed border-border">
        <MessageSquare className="w-7 h-7 text-muted-foreground/50 stroke-[1.5] mb-2" aria-hidden="true" />
        <p className="text-sm font-medium text-foreground">No reviews yet for this space.</p>
        <p className="text-xs text-muted-foreground mt-1">
          Be the first to share your experience!
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        <div className="divide-y divide-border">
          {reviews.map((r) => (
            <ReviewRow key={r.id} review={r} />
          ))}
        </div>

        <div className="flex justify-start pt-2 border-t border-border">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpenAllReviews(true)}
            className="min-h-[40px] sm:min-h-[36px] px-4"
          >
            View All Reviews
          </Button>
        </div>
      </div>

      <Dialog open={openAllReviews} onOpenChange={setOpenAllReviews}>
        <DialogContent className="w-[95vw] sm:max-w-2xl lg:max-w-3xl max-h-[85vh] overflow-y-auto rounded-dialog p-5 sm:p-6 space-y-4">
          <DialogHeader>
            <DialogTitle className="font-display text-lg sm:text-xl font-semibold">
              All Reviews
            </DialogTitle>
          </DialogHeader>

          <div className="divide-y divide-border">
            {allReviews.map((r) => (
              <ReviewRow key={r.id} review={r} />
            ))}

            {allReviews.length === 0 && !loadingAll && (
              <p className="text-sm text-muted-foreground text-center py-8">
                No reviews yet.
              </p>
            )}
          </div>

          {hasMore && (
            <Button
              type="button"
              variant="outline"
              className="w-full min-h-[44px]"
              onClick={loadMore}
              disabled={loadingAll}
            >
              {loadingAll ? (
                <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                "Load More"
              )}
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ReviewsList;