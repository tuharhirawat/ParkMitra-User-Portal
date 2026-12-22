import { Car, BarChart3, IndianRupee, Star, Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface SummaryCardsProps {
  listingsCount: number;
  totalBookings: number;
  totalEarnings: number;
  avgRating: string;
}

const EARNINGS_TOOLTIP =
  "Your potential share after ParkMitra's commission. Cancelled bookings are not included. This is the amount that goes into your payouts.";

const SummaryCards = ({ listingsCount, totalBookings, totalEarnings, avgRating }: SummaryCardsProps) => (
  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
    <div className="bg-card border border-border rounded-card p-4 sm:p-5 min-w-0 flex flex-col justify-between gap-2">
      <div className="flex items-center gap-2 text-muted-foreground text-[13px] sm:text-sm min-w-0">
        <Car className="w-[18px] h-[18px] shrink-0 text-primary" aria-hidden="true" />
        <span className="leading-snug">My Spaces</span>
      </div>
      <p className="text-[26px] sm:text-[30px] leading-tight font-semibold text-foreground tabular-nums">
        {listingsCount}
      </p>
    </div>

    <div className="bg-card border border-border rounded-card p-4 sm:p-5 min-w-0 flex flex-col justify-between gap-2">
      <div className="flex items-center gap-2 text-muted-foreground text-[13px] sm:text-sm min-w-0">
        <BarChart3 className="w-[18px] h-[18px] shrink-0 text-primary" aria-hidden="true" />
        <span className="leading-snug">Total Bookings</span>
      </div>
      <p className="text-[26px] sm:text-[30px] leading-tight font-semibold text-foreground tabular-nums">
        {totalBookings}
      </p>
    </div>

    <div className="bg-card border border-border rounded-card p-4 sm:p-5 min-w-0 flex flex-col justify-between gap-2">
      <div className="flex items-center gap-1.5 text-muted-foreground text-[13px] sm:text-sm min-w-0 flex-wrap">
        <IndianRupee className="w-[18px] h-[18px] shrink-0 text-primary" aria-hidden="true" />
        <span className="leading-snug">Potential earnings</span>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label="About your earnings"
              className="text-muted-foreground hover:text-foreground inline-flex items-center justify-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs text-xs leading-relaxed">
            {EARNINGS_TOOLTIP}
          </TooltipContent>
        </Tooltip>
      </div>
      <p className="text-[26px] sm:text-[30px] leading-tight font-semibold text-foreground tabular-nums break-words">
        ₹{totalEarnings.toLocaleString()}
      </p>
    </div>

    <div className="bg-card border border-border rounded-card p-4 sm:p-5 min-w-0 flex flex-col justify-between gap-2">
      <div className="flex items-center gap-2 text-muted-foreground text-[13px] sm:text-sm min-w-0">
        <Star className="w-[18px] h-[18px] shrink-0 text-brass-readable" aria-hidden="true" />
        <span className="leading-snug">Avg Rating</span>
      </div>
      <p className="text-[26px] sm:text-[30px] leading-tight font-semibold text-foreground tabular-nums">
        {avgRating}
      </p>
    </div>
  </div>
);

export default SummaryCards;