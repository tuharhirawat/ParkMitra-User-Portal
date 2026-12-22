import React, { useMemo } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ParkingSlot } from "@/types/spaceDetails";

interface SlotSelectorProps {
  selectedVehicle: string;
  filteredVehicleSlots: ParkingSlot[];
  availableSlots: ParkingSlot[];
  loadingSlots: boolean;
  selectedSlotId: string;
  setSelectedSlotId: React.Dispatch<React.SetStateAction<string>>;
  errors: Record<string, string>;
  setErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}

const SlotSelector = ({
  selectedVehicle,
  filteredVehicleSlots,
  availableSlots,
  loadingSlots,
  selectedSlotId,
  setSelectedSlotId,
  errors,
  setErrors,
}: SlotSelectorProps) => {
  const sortedSlots = useMemo(
    () =>
      [...filteredVehicleSlots].sort((a, b) =>
        a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: "base" }),
      ),
    [filteredVehicleSlots],
  );

  if (!selectedVehicle || filteredVehicleSlots.length === 0) {
    return null;
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-2">
        <label className="text-[13px] font-medium text-foreground">
          Select Parking Slot
        </label>
        <span className="text-xs text-muted-foreground tabular-nums">
          {availableSlots.length} of {filteredVehicleSlots.length} available
        </span>
      </div>

      {loadingSlots ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
          <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none text-primary" aria-hidden="true" />
          <span>Loading slots...</span>
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(64px,1fr))] gap-2">
          {sortedSlots.map((slot) => {
            const isAvailable = availableSlots.some((a) => a.id === slot.id);
            const isSelected = selectedSlotId === slot.id;
            return (
              <button
                key={slot.id}
                type="button"
                disabled={!isAvailable}
                aria-pressed={isSelected}
                className={cn(
                  "min-h-[44px] py-2 px-2.5 rounded-control text-xs font-mono font-semibold border tabular-nums transition-[background-color,border-color,color] [transition-duration:150ms] ease-oxford focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
                  isSelected
                    ? "bg-primary text-primary-foreground border-primary"
                    : isAvailable
                      ? "bg-card border-input hover:border-primary hover:bg-accent/50 text-foreground"
                      : "bg-muted text-muted-foreground border-border opacity-60 cursor-not-allowed line-through",
                )}
                onClick={() => {
                  setSelectedSlotId(slot.id);
                  setErrors((prev) => ({ ...prev, slot: "" }));
                }}
              >
                {slot.label}
              </button>
            );
          })}
        </div>
      )}

      {errors.slot && (
        <p role="alert" className="text-xs text-danger mt-1.5">
          {errors.slot}
        </p>
      )}
      {availableSlots.length === 0 && (
        <p role="alert" className="text-xs text-danger mt-2">
          No slots available for selected time
        </p>
      )}
    </div>
  );
};

export default SlotSelector;