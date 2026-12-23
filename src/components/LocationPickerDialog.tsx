import { useRef } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import MapWithSearch from "@/components/MapWithSearch";

interface LocationPickerDialogProps {
  open: boolean;
  pendingLocation: any;
  isFetchingLocation: boolean;
  onOpenChange: (open: boolean) => void;
  onLoadingChange: (loading: boolean) => void;
  onSelect: (loc: any) => void;
  onConfirm: () => void;
  contentClassName?: string;
}

const LocationPickerDialog = ({
  open,
  pendingLocation,
  isFetchingLocation,
  onOpenChange,
  onLoadingChange,
  onSelect,
  onConfirm,
  contentClassName = "w-[calc(100%-1rem)] max-w-xl rounded-dialog border border-border bg-card p-5",
}: LocationPickerDialogProps) => {
  const mapRef = useRef<any>(null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={contentClassName}>
        <div>
          <DialogTitle className="font-display text-lg font-semibold text-foreground">
            Select Location
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground mt-1">
            Search for an address, drag the marker, or use your current location.
          </DialogDescription>
        </div>

        <div className="space-y-2">
          <div className="h-[340px] overflow-hidden rounded-media border border-border">
            <MapWithSearch
              ref={mapRef}
              onLoadingChange={onLoadingChange}
              initialLocation={pendingLocation}
              onSelect={onSelect}
            />
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={isFetchingLocation}
            onClick={() => mapRef.current?.useCurrentLocation()}
            className="flex-1 min-h-[44px] sm:min-h-[40px] rounded-control"
          >
            {isFetchingLocation
              ? "Fetching location..."
              : "Use Current Location"}
          </Button>

          <Button
            type="button"
            disabled={!pendingLocation}
            onClick={onConfirm}
            className="flex-1 min-h-[44px] sm:min-h-[40px] rounded-control"
          >
            Confirm Location
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LocationPickerDialog;