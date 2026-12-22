import { useEffect, useRef, useState } from "react";
import { Star, MapPin, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { type ParkingSpaceSearchDashboardSummary } from "@/types/spaceDetails";
import { calculateDistanceMeters } from "@/lib/distance";
import { VEHICLE_TYPE_META } from "@/enums/vehicleTypeEnum";
import { cn } from "@/lib/utils";
import NoImagePlaceholder from "@/components/NoImagePlaceholder";

interface ParkingCardProps {
  space: ParkingSpaceSearchDashboardSummary;
  userLocation: { lat: number; lng: number } | null;
  onNavigate?: () => void;
}

const ParkingCard = ({ space, userLocation, onNavigate }: ParkingCardProps) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
    const el = imgRef.current;
    setImgLoaded(Boolean(el?.complete && el.naturalWidth > 0));
  }, [space.imageUrl]);

  const rawDistance = userLocation
    ? calculateDistanceMeters(userLocation.lat, userLocation.lng, space.lat, space.lng)
    : null;

  const distance = rawDistance ? Math.round(rawDistance / 50) * 50 : null;
  const showImage = Boolean(space.imageUrl && !imgError);
  const reviewLabel = space.reviewCount === 1 ? "review" : "reviews";

  return (
    <Link
      to={`/space/db_${space.id}`}
      aria-label={`View parking details: ${space.title}`}
      onClick={onNavigate}
      className="group block h-full min-w-0 rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <article className="bg-card text-card-foreground border border-border rounded-card overflow-hidden h-full flex flex-col transition-[transform,border-color] [transition-duration:180ms] ease-oxford [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/40">
        <div className="relative w-full aspect-[16/10] overflow-hidden bg-muted shrink-0">
          {showImage ? (
            <>
              {!imgLoaded && (
                <div className="absolute inset-0">
                  <NoImagePlaceholder />
                </div>
              )}
              <img
                ref={imgRef}
                src={space.imageUrl!}
                alt={space.title}
                loading="lazy"
                onLoad={() => setImgLoaded(true)}
                onError={() => {
                  setImgError(true);
                  setImgLoaded(false);
                }}
                className={cn(
                  "w-full h-full object-cover transition-[opacity,transform] [transition-duration:220ms] ease-oxford [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.02]",
                  imgLoaded ? "opacity-100" : "opacity-0",
                )}
              />
            </>
          ) : (
            <div className="absolute inset-0">
              <NoImagePlaceholder />
            </div>
          )}

          {space.hasCctv && (
            <span className="absolute top-2.5 right-2.5 bg-card/95 border border-border text-foreground rounded-status px-2 py-0.5 text-[11px] font-medium flex items-center gap-1">
              <Shield className="w-3 h-3 text-primary shrink-0" aria-hidden="true" />
              CCTV
            </span>
          )}
        </div>

        <div className="p-4 flex flex-col flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2.5 min-w-0">
            <h3 className="font-display font-semibold text-foreground text-[16px] sm:text-[17px] leading-[1.3] break-words min-w-0">
              {space.title}
            </h3>
            {space.reviewCount > 0 ? (
              <div
                className="flex items-center gap-1 text-[13px] shrink-0 pt-0.5 tabular-nums"
                aria-label={`Rated ${space.rating} out of 5 from ${space.reviewCount} ${reviewLabel}`}
              >
                <Star
                  className="w-3.5 h-3.5 text-brass-readable fill-brass-decorative shrink-0"
                  aria-hidden="true"
                />
                <span className="font-semibold text-foreground">{space.rating}</span>
                <span className="text-muted-foreground text-xs">({space.reviewCount})</span>
              </div>
            ) : (
              <span className="text-xs text-muted-foreground shrink-0 pt-0.5">
                No reviews yet
              </span>
            )}
          </div>

          <div className="mt-2 flex items-start gap-1.5 text-[13px] leading-snug text-muted-foreground min-w-0">
            <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="min-w-0 break-words">{space.address}</span>
          </div>

          <div className="mt-3 pb-4 flex flex-wrap items-center gap-1.5">
            {distance !== null && (
              <Badge variant="secondary" className="text-[11px] font-medium tabular-nums">
                ~{distance}m from you
              </Badge>
            )}
            {space.vehicleTypes.map((type) => {
              const { label, icon: Icon } = VEHICLE_TYPE_META[type];
              return (
                <Badge
                  key={type}
                  variant="outline"
                  className="text-[11px] font-medium gap-1 bg-background/60"
                >
                  <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                  {label}
                </Badge>
              );
            })}
          </div>

          <div className="mt-auto pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-baseline gap-0.5 tabular-nums min-w-0">
              <span className="text-[20px] sm:text-[21px] font-semibold tracking-tight text-foreground leading-none">
                ₹{space.pricePerHour}
              </span>
              <span className="text-xs sm:text-[13px] text-muted-foreground">/hr</span>
            </div>
            <span
              className={cn(
                buttonVariants({ size: "sm" }),
                "min-h-[44px] sm:min-h-[38px] sm:h-9 px-4 shrink-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:bg-primary-hover",
              )}
            >
              Book Now
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
};

export default ParkingCard;
