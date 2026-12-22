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
  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
    <div className="bg-card border border-border rounded-card p-5">
      <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
        <Car className="w-4 h-4 shrink-0" aria-hidden="true" /> My Spaces
      </div>
      <p className="text-2xl font-bold text-foreground tabular-nums">{listingsCount}</p>
    </div>
    <div className="bg-card border border-border rounded-card p-5">
      <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
        <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" /> Total Bookings
      </div>
      <p className="text-2xl font-bold text-foreground tabular-nums">{totalBookings}</p>
    </div>
    <div className="bg-card border border-border rounded-card p-5">
      <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
        <IndianRupee className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Potential earnings</span>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label="About your earnings"
              className="text-muted-foreground hover:text-foreground inline-flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs text-xs leading-relaxed">
            {EARNINGS_TOOLTIP}
          </TooltipContent>
        </Tooltip>
      </div>
      <p className="text-2xl font-bold text-foreground tabular-nums">₹{totalEarnings.toLocaleString()}</p>
    </div>
    <div className="bg-card border border-border rounded-card p-5">
      <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
        <Star className="w-4 h-4 shrink-0" aria-hidden="true" /> Avg Rating
      </div>
      <p className="text-2xl font-bold text-foreground tabular-nums">{avgRating}</p>
    </div>
  </div>
);

export default SummaryCards;