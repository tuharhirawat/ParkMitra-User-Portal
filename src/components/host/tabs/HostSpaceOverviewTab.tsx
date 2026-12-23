import type { RefObject } from "react";
import { Pencil, ParkingCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Space, ParkingSlot } from "@/types/host";

interface HostSpaceOverviewTabProps {
  space: Space;
  carSlots: ParkingSlot[];
  bikeSlots: ParkingSlot[];
  onEdit: () => void;
  onEditSlots: () => void;
  editButtonRef?: RefObject<HTMLButtonElement | null>;
  editSlotsButtonRef?: RefObject<HTMLButtonElement | null>;
}

const HostSpaceOverviewTab = ({
  space,
  carSlots,
  bikeSlots,
  onEdit,
  onEditSlots,
  editButtonRef,
  editSlotsButtonRef,
}: HostSpaceOverviewTabProps) => {
  return (
    <div className="bg-card border border-border rounded-card p-4 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h3 className="font-display font-semibold text-foreground text-base">
            Description
          </h3>

          <p className="text-sm text-muted-foreground leading-relaxed break-words">
            {space.description || "No description added yet."}
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
          <Button
            ref={editButtonRef}
            size="sm"
            variant="outline"
            className="gap-1.5 min-h-[44px] sm:min-h-[38px]"
            onClick={onEdit}
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            Edit Details
          </Button>

          <Button
            ref={editSlotsButtonRef}
            size="sm"
            variant="outline"
            className="gap-1.5 min-h-[44px] sm:min-h-[38px]"
            onClick={onEditSlots}
          >
            <ParkingCircle className="w-3.5 h-3.5" aria-hidden="true" />
            Edit Slots
          </Button>
        </div>
      </div>

      {space.features && space.features.length > 0 && (
        <div className="pt-4 border-t border-border space-y-2.5">
          <h3 className="font-display font-semibold text-foreground text-sm">Features</h3>

          <div className="flex flex-wrap gap-2">
            {space.features.map((f) => (
              <Badge key={f} variant="outline" className="rounded-status bg-secondary/60 border-border text-foreground font-normal">
                {f}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-border">
        <div>
          <dt className="text-xs text-muted-foreground">Price / hour</dt>
          <dd className="text-base font-semibold text-foreground tabular-nums mt-0.5">
            ₹{space.pricePerHour}
          </dd>
        </div>

        {space.pricePerDay ? (
          <div>
            <dt className="text-xs text-muted-foreground">Price / day</dt>
            <dd className="text-base font-semibold text-foreground tabular-nums mt-0.5">
              ₹{space.pricePerDay}
            </dd>
          </div>
        ) : null}

        <div>
          <dt className="text-xs text-muted-foreground">Available Car slots</dt>
          <dd className="text-base font-semibold text-foreground tabular-nums mt-0.5">
            {carSlots.length}
          </dd>
        </div>

        <div>
          <dt className="text-xs text-muted-foreground">Available Bike slots</dt>
          <dd className="text-base font-semibold text-foreground tabular-nums mt-0.5">
            {bikeSlots.length}
          </dd>
        </div>
      </dl>

      <p className="text-xs text-muted-foreground pt-4 border-t border-border leading-relaxed">
        Space Details have cooldown period before they can be changed again.
        For any urgent changes or corrections, please contact support.
      </p>
    </div>
  );
};

export default HostSpaceOverviewTab;