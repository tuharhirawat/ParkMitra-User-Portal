import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { HostSpaceListing, ListingStatus } from "@/types/hostSpaceListings";
import NoImagePlaceholder from "@/components/NoImagePlaceholder";

interface SpaceListingSummaryCardsProps {
  space: HostSpaceListing;
  status: ListingStatus;
  onReapply?: (space: HostSpaceListing) => void;
  onCancel?: (space: HostSpaceListing) => void;
}

const SpaceListingSummaryCards = ({
  space,
  status,
  onReapply,
  onCancel,
}: SpaceListingSummaryCardsProps) => {
  return (
    <Card className="w-full rounded-card border-border bg-card">
      <CardContent className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="w-full sm:w-36 aspect-[4/3] sm:aspect-auto sm:h-28 rounded-media overflow-hidden border border-border bg-muted shrink-0">
            {space.imageUrl ? (
              <img
                src={space.imageUrl}
                alt={space.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full">
                <NoImagePlaceholder />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 flex flex-col justify-between">
            <div>
              <h3 className="font-display font-semibold text-base sm:text-lg text-foreground mb-1 break-words">
                {space.title}
              </h3>

              <p className="text-muted-foreground text-sm break-words leading-relaxed">
                {space.address}
                {space.city ? `, ${space.city}` : ""}
              </p>
            </div>

            {status === "rejected" && space.rejectionReason && (
              <div className="mt-4 space-y-3">
                <div className="rounded-control border border-danger-border bg-danger-surface px-3.5 py-2.5 text-sm text-foreground break-words">
                  <span className="font-semibold text-danger">Reason:</span>{" "}
                  {space.rejectionReason}
                </div>

                {onReapply && (
                  <Button
                    className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px]"
                    onClick={() => onReapply(space)}
                  >
                    Reapply
                  </Button>
                )}
              </div>
            )}

            {status === "pending" && onCancel && (
              <div className="mt-4 pt-3 border-t border-border flex justify-end">
                <Button
                  variant="outline"
                  className="w-full sm:w-auto min-h-[44px] sm:min-h-[40px] text-danger border-danger-border hover:bg-danger-surface hover:text-danger"
                  onClick={() => onCancel(space)}
                >
                  <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
                  Cancel Listing
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default SpaceListingSummaryCards;