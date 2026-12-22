import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BookingTab,
  HistoryFilter,
  MyBookingsSort,
  RefundFilter,
  SortDirection,
} from "@/constants/statuses";
import { VehicleType } from "@/enums/vehicleTypeEnum";
import { isInvalidDateRange } from "@/hooks/useMyBookings";
import { cn } from "@/lib/utils";
import type { MyBookingsTabState } from "@/types/booking";

const SORT_OPTIONS: { value: MyBookingsSort; label: string }[] = [
  { value: MyBookingsSort.created, label: "Booked on" },
  { value: MyBookingsSort.date, label: "Booking date" },
  { value: MyBookingsSort.amount, label: "Amount" },
  { value: MyBookingsSort.space, label: "Space name" },
  { value: MyBookingsSort.vehicle, label: "Vehicle" },
  { value: MyBookingsSort.duration, label: "Duration" },
];

const HISTORY_STATUS_OPTIONS: { value: HistoryFilter; label: string }[] = [
  { value: HistoryFilter.all, label: "All" },
  { value: HistoryFilter.completed, label: "Completed" },
  { value: HistoryFilter.cancelled, label: "Cancelled" },
];

const REFUND_FILTER_OPTIONS: { value: RefundFilter; label: string }[] = [
  { value: RefundFilter.all, label: "All" },
  { value: RefundFilter.pending, label: "Refund pending" },
  { value: RefundFilter.refunded, label: "Refunded" },
  { value: RefundFilter.none, label: "No refund" },
];

const VEHICLE_LABELS: Record<VehicleType, string> = {
  [VehicleType.Car]: "Car",
  [VehicleType.Bike]: "Bike",
};

const HISTORY_STATUS_LABELS: Record<HistoryFilter, string> = {
  [HistoryFilter.all]: "All",
  [HistoryFilter.completed]: "Completed",
  [HistoryFilter.cancelled]: "Cancelled",
};

const REFUND_LABELS: Record<RefundFilter, string> = {
  [RefundFilter.all]: "All",
  [RefundFilter.pending]: "Refund pending",
  [RefundFilter.refunded]: "Refunded",
  [RefundFilter.none]: "No refund",
};

function useIsSmallScreen(): boolean {
  const [isSmall, setIsSmall] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 640,
  );

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 639px)");
    const onChange = () => setIsSmall(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isSmall;
}

interface MyBookingsToolbarProps {
  tab: BookingTab;
  state: MyBookingsTabState;
  onUpdate: (patch: Partial<MyBookingsTabState>) => void;
  onClearAll: () => void;
}

const MyBookingsToolbar = ({
  tab,
  state,
  onUpdate,
  onClearAll,
}: MyBookingsToolbarProps) => {
  const isSmallScreen = useIsSmallScreen();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchInput, setSearchInput] = useState(state.search);
  const isHistory = tab === BookingTab.history;
  const invalidDateRange = isInvalidDateRange(state.dateFrom, state.dateTo);

  useEffect(() => {
    setSearchInput(state.search);
  }, [state.search]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === state.search) return;

    const timer = window.setTimeout(() => {
      onUpdate({ search: trimmed, page: 1 });
    }, 400);

    return () => window.clearTimeout(timer);
  }, [searchInput, state.search, onUpdate]);

  const activeChips: { key: string; label: string; onRemove: () => void }[] = [];

  if (state.search) {
    activeChips.push({
      key: "search",
      label: `Search: "${state.search}"`,
      onRemove: () => {
        setSearchInput("");
        onUpdate({ search: "", page: 1 });
      },
    });
  }

  if (state.vehicleType) {
    activeChips.push({
      key: "vehicleType",
      label: `Vehicle: ${VEHICLE_LABELS[state.vehicleType]}`,
      onRemove: () => onUpdate({ vehicleType: "", page: 1 }),
    });
  }

  if (state.dateFrom) {
    activeChips.push({
      key: "dateFrom",
      label: `From: ${state.dateFrom}`,
      onRemove: () => onUpdate({ dateFrom: "", page: 1 }),
    });
  }

  if (state.dateTo) {
    activeChips.push({
      key: "dateTo",
      label: `To: ${state.dateTo}`,
      onRemove: () => onUpdate({ dateTo: "", page: 1 }),
    });
  }

  if (isHistory && state.historyFilter !== HistoryFilter.all) {
    activeChips.push({
      key: "historyFilter",
      label: `Status: ${HISTORY_STATUS_LABELS[state.historyFilter]}`,
      onRemove: () => onUpdate({ historyFilter: HistoryFilter.all, page: 1 }),
    });
  }

  if (isHistory && state.refund !== RefundFilter.all) {
    activeChips.push({
      key: "refund",
      label: `Refund: ${REFUND_LABELS[state.refund]}`,
      onRemove: () => onUpdate({ refund: RefundFilter.all, page: 1 }),
    });
  }

  const filterCount = activeChips.filter((c) => c.key !== "search").length;

  const filterForm = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`vehicle-filter-${tab}`}>Vehicle type</Label>
        <Select
          value={state.vehicleType || "all"}
          onValueChange={(value) =>
            onUpdate({
              vehicleType: value === "all" ? "" : (value as VehicleType),
              page: 1,
            })
          }
        >
          <SelectTrigger id={`vehicle-filter-${tab}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value={VehicleType.Car}>Car</SelectItem>
            <SelectItem value={VehicleType.Bike}>Bike</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor={`date-from-${tab}`}>From date</Label>
          <Input
            id={`date-from-${tab}`}
            type="date"
            value={state.dateFrom}
            onChange={(e) => onUpdate({ dateFrom: e.target.value, page: 1 })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`date-to-${tab}`}>To date</Label>
          <Input
            id={`date-to-${tab}`}
            type="date"
            value={state.dateTo}
            onChange={(e) => onUpdate({ dateTo: e.target.value, page: 1 })}
          />
        </div>
      </div>

      {invalidDateRange && (
        <p role="alert" className="text-xs text-danger">
          From date cannot be after To date.
        </p>
      )}

      {isHistory && (
        <>
          <div className="space-y-1.5">
            <Label htmlFor={`status-filter-${tab}`}>Status</Label>
            <Select
              value={state.historyFilter}
              onValueChange={(value) =>
                onUpdate({ historyFilter: value as HistoryFilter, page: 1 })
              }
            >
              <SelectTrigger id={`status-filter-${tab}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {HISTORY_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`refund-filter-${tab}`}>Refund</Label>
            <Select
              value={state.refund}
              onValueChange={(value) =>
                onUpdate({ refund: value as RefundFilter, page: 1 })
              }
            >
              <SelectTrigger id={`refund-filter-${tab}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REFUND_FILTER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-border">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setSearchInput("");
            onClearAll();
          }}
        >
          Clear all
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() => setFiltersOpen(false)}
        >
          Done
        </Button>
      </div>
    </div>
  );

  const filterTrigger = (
    <Button
      type="button"
      variant="outline"
      className={cn(
        "gap-2 shrink-0 min-h-[44px] sm:min-h-[40px] px-3.5 tabular-nums",
        (filterCount > 0 || filtersOpen) &&
          "bg-accent text-accent-foreground border-primary/40 hover:bg-accent",
      )}
    >
      <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
      <span>{filterCount > 0 ? `Filters (${filterCount})` : "Filters"}</span>
    </Button>
  );

  return (
    <div className="space-y-3 mb-4">
      <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by space, address, city, vehicle number or booking ID"
            aria-label="Search bookings"
            className="pl-9 pr-10 min-h-[44px] sm:min-h-[40px] bg-card"
          />
          {searchInput && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchInput("");
                onUpdate({ search: "", page: 1 });
              }}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary rounded-control transition-colors [transition-duration:140ms]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:shrink-0">
          <Select
            value={state.sortBy}
            onValueChange={(value) =>
              onUpdate({ sortBy: value as MyBookingsSort, page: 1 })
            }
          >
            <SelectTrigger
              className="flex-1 min-w-[140px] sm:flex-none sm:w-[152px] min-h-[44px] sm:min-h-[40px] bg-card"
              aria-label="Sort bookings by"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="min-w-[44px] min-h-[44px] sm:min-w-[40px] sm:min-h-[40px] shrink-0"
            aria-label={
              state.sortOrder === SortDirection.asc
                ? "Sort ascending. Click to sort descending"
                : "Sort descending. Click to sort ascending"
            }
            onClick={() =>
              onUpdate({
                sortOrder:
                  state.sortOrder === SortDirection.asc
                    ? SortDirection.desc
                    : SortDirection.asc,
                page: 1,
              })
            }
          >
            {state.sortOrder === SortDirection.asc ? (
              <ArrowUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
            )}
          </Button>

          {isSmallScreen ? (
            <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
              <SheetTrigger asChild>{filterTrigger}</SheetTrigger>
              <SheetContent side="bottom" className="rounded-t-dialog max-h-[85vh] overflow-y-auto">
                <SheetHeader className="mb-4 text-left">
                  <SheetTitle>Filters</SheetTitle>
                </SheetHeader>
                {filterForm}
              </SheetContent>
            </Sheet>
          ) : (
            <Popover open={filtersOpen} onOpenChange={setFiltersOpen}>
              <PopoverTrigger asChild>{filterTrigger}</PopoverTrigger>
              <PopoverContent align="end" className="w-80 rounded-dialog border-border">
                {filterForm}
              </PopoverContent>
            </Popover>
          )}
        </div>
      </div>

      {invalidDateRange && (
        <p role="alert" className="text-xs text-danger">
          From date cannot be after To date. Date filters are not applied until corrected.
        </p>
      )}

      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 transition-opacity [transition-duration:200ms]">
          {activeChips.map((chip) => (
            <Badge
              key={chip.key}
              variant="secondary"
              className="gap-1.5 pr-1.5 py-1 rounded-status border border-border bg-secondary text-foreground text-xs font-normal"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                aria-label={`Remove ${chip.label} filter`}
                onClick={chip.onRemove}
                className="rounded-sm p-0.5 hover:bg-muted-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            </Badge>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2.5 text-xs text-primary hover:text-primary-hover"
            onClick={() => {
              setSearchInput("");
              onClearAll();
            }}
          >
            Clear all
          </Button>
        </div>
      )}
    </div>
  );
};

export default MyBookingsToolbar;
