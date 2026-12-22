import { MapPin, Star, CalendarClock, IndianRupee, ImageOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getStatusStyles } from "@/lib/hostDashboardHelpers";
import { SpaceCardData } from "@/types/host";

interface SpaceCardProps {
  space: SpaceCardData;
  onSelect: (spaceId: string) => void;
}

const SpaceCard = ({ space, onSelect }: SpaceCardProps) => {
  const statusStyles = getStatusStyles(space.listingStatus);
  const cover = space.imageUrls?.[0];

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(space.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(space.id);
        }
      }}
      aria-label={`Manage parking space: ${space.title}`}
      className="group bg-card border border-border rounded-card p-4 h-full flex flex-col gap-3 cursor-pointer transition-[transform,border-color,box-shadow] [transition-duration:220ms] ease-oxford [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/40 [@media(hover:hover)_and_(pointer:fine)]:hover:card-shadow-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <div className="relative aspect-[16/10] rounded-media overflow-hidden bg-muted shrink-0">
        {cover ? (
          <img
            src={cover}
            alt={space.title}
            className="w-full h-full object-cover transition-transform [transition-duration:220ms] ease-oxford [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-muted-foreground">
            <ImageOff className="w-5 h-5" aria-hidden="true" />
            <span className="text-xs font-medium">No image available</span>
          </div>
        )}
      </div>

      {/* Body status row (no overlapping photo overlays) */}
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="outline" className={`rounded-status px-2 py-0.5 text-xs font-medium ${statusStyles.className}`}>
          {statusStyles.text}
        </Badge>
        <Badge
          variant="outline"
          className={`rounded-status px-2 py-0.5 text-xs font-medium ${
            space.activeCount > 0
              ? "bg-success-surface text-success border-success-border"
              : space.available
              ? "bg-info-surface text-info border-info-border"
              : "bg-danger-surface text-danger border-danger-border"
          }`}
        >
          {space.activeCount > 0 ? `${space.activeCount} In Use` : space.available ? "Available" : "Disabled"}
        </Badge>
      </div>

      <div className="space-y-1 min-w-0">
        <h3 className="font-display font-semibold text-foreground leading-snug break-words">{space.title}</h3>
        <p className="text-sm text-muted-foreground flex items-start gap-1.5 min-w-0">
          <MapPin className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" aria-hidden="true" />
          <span className="break-words min-w-0">
            {space.address}, {space.city}
          </span>
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <span className="flex items-center gap-1 text-muted-foreground tabular-nums">
          <Star className="w-3.5 h-3.5 text-brass-readable fill-brass-decorative shrink-0" aria-hidden="true" />
          {space.reviewCount > 0 ? `${space.rating.toFixed(1)} (${space.reviewCount})` : "No reviews yet"}
        </span>
        <span className="flex items-center gap-1 text-muted-foreground tabular-nums">
          <CalendarClock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {space.upcomingCount} upcoming
        </span>
      </div>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
        <span className="text-xs text-muted-foreground tabular-nums">
          ₹{space.pricePerHour}/hr · {space.totalBookings} bookings
        </span>
        <span className="flex items-center font-semibold text-foreground tabular-nums">
          <IndianRupee className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {space.earnings.toLocaleString("en-IN")}
        </span>
      </div>
    </div>
  );
};

export default SpaceCard;