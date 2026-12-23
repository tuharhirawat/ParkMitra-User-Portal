import { useEffect, useRef, useState, type RefObject } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Car, Bike, Loader2, Plus, RefreshCw } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import api, { getErrorMessage } from "@/services/api";
import { ParkingSlot } from "@/types/host";

interface SlotManagementDialogProps {
  open: boolean;
  spaceId?: string;
  spaceTitle?: string;
  slots: ParkingSlot[];
  slotsStale?: boolean;
  refreshingSlots?: boolean;
  onRefresh?: () => Promise<boolean>;
  onClose: () => void;
  onChanged: () => Promise<boolean | void> | boolean | void; // parent refetches after any add/toggle/delete
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
}

type PendingSlotAction =
  | { type: "add" }
  | { type: "toggle"; slotId: string }
  | { type: "refresh" }
  | null;

const SlotManagementDialog = ({
  open,
  spaceId,
  spaceTitle,
  slots,
  slotsStale = false,
  refreshingSlots = false,
  onRefresh,
  onClose,
  onChanged,
  returnFocusRef,
}: SlotManagementDialogProps) => {
  const [newSlotType, setNewSlotType] = useState("car");
  const [pendingAction, setPendingAction] = useState<PendingSlotAction>(null);
  const [localStale, setLocalStale] = useState(false);
  const [staleReason, setStaleReason] = useState<"add" | "toggle" | null>(null);
  const operationInFlightRef = useRef(false);

  const isStale = slotsStale || localStale;
  const controlsLocked = pendingAction !== null || isStale || refreshingSlots;

  useEffect(() => {
    setLocalStale(false);
    setStaleReason(null);
  }, [spaceId]);

  useEffect(() => {
    if (!slotsStale && !localStale) {
      setStaleReason(null);
    }
  }, [slotsStale, localStale]);

  const refreshAfterMutation = async (reason: "add" | "toggle"): Promise<boolean> => {
    let refreshed = true;
    try {
      const result = await onChanged();
      if (result === false) {
        refreshed = false;
      }
    } catch {
      refreshed = false;
    }

    if (!refreshed) {
      setLocalStale(true);
      setStaleReason(reason);
      toast.warning(
        reason === "add"
          ? "Slot added, but latest availability could not be refreshed. Refresh availability before making another change."
          : "Slot updated, but latest availability could not be refreshed. Refresh availability before making another change."
      );
      return false;
    }

    setLocalStale(false);
    setStaleReason(null);
    return true;
  };

  const handleAddSlot = async () => {
    if (!spaceId || operationInFlightRef.current || isStale || refreshingSlots) return;
    operationInFlightRef.current = true;
    setPendingAction({ type: "add" });

    try {
      const { data } = await api.post("/Host/slot/add", { spaceId, vehicleType: newSlotType });
      const refreshed = await refreshAfterMutation("add");
      if (refreshed) {
        toast.success(data.message);
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
    } finally {
      operationInFlightRef.current = false;
      setPendingAction(null);
    }
  };

  const handleToggleSlot = async (slotId: string) => {
    if (operationInFlightRef.current || isStale || refreshingSlots) return;
    operationInFlightRef.current = true;
    setPendingAction({ type: "toggle", slotId });

    try {
      await api.patch(`/Host/toggle/slot/${slotId}`);
      await refreshAfterMutation("toggle");
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
    } finally {
      operationInFlightRef.current = false;
      setPendingAction(null);
    }
  };

  const handleRetryRefresh = async () => {
    if (operationInFlightRef.current || refreshingSlots) return;
    operationInFlightRef.current = true;
    setPendingAction({ type: "refresh" });

    try {
      const refreshed = onRefresh ? await onRefresh() : (await onChanged()) !== false;
      if (refreshed) {
        setLocalStale(false);
        setStaleReason(null);
        toast.success("Slot availability refreshed");
      } else {
        setLocalStale(true);
        toast.warning("Could not refresh slot availability. Please try again.");
      }
    } catch {
      setLocalStale(true);
      toast.warning("Could not refresh slot availability. Please try again.");
    } finally {
      operationInFlightRef.current = false;
      setPendingAction(null);
    }
  };

  // const handleDeleteSlot = async (slotId: string) => {
  //   try {
  //     await api.delete(`/Host/slots/${slotId}/delete`);
  //     toast.success("Slot removed");
  //     onChanged();
  //   } catch (err: any) {
  //     toast.error(err?.response?.data?.message ?? "Failed to delete slot");
  //   }
  // };

  const carSlots = slots.filter((slot) => slot.vehicleType.toLowerCase() === "car");
  const bikeSlots = slots.filter((slot) => slot.vehicleType.toLowerCase() === "bike");
  const otherSlots = slots.filter(
    (slot) => !["car", "bike"].includes(slot.vehicleType.toLowerCase())
  );

  const renderSlotGroup = (title: string, icon: React.ReactNode, groupSlots: ParkingSlot[]) => {
    if (groupSlots.length === 0) return null;

    return (
      <section className="space-y-2.5" aria-label={`${title} slots`}>
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
            {icon}
            {title}
          </h3>
          <span className="text-xs text-muted-foreground tabular-nums">
            {groupSlots.length} {groupSlots.length === 1 ? "slot" : "slots"}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {groupSlots.map((slot) => (
            <div
              key={slot.id}
              className="flex items-center justify-between gap-2 min-h-[48px] px-3 py-2 rounded-control border border-border bg-background/60"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-sm font-semibold text-foreground truncate">
                  {slot.label}
                </span>
                <Badge
                  variant="outline"
                  className={`text-[11px] rounded-status shrink-0 ${
                    slot.isActive
                      ? "bg-success-surface text-success border-success-border"
                      : "bg-danger-surface text-danger border-danger-border"
                  }`}
                >
                  {slot.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="flex gap-1 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-[36px] sm:min-h-[32px] px-2.5 text-xs rounded-control gap-1.5"
                  disabled={controlsLocked}
                  onClick={() => handleToggleSlot(slot.id)}
                  aria-label={`${slot.isActive ? "Disable" : "Enable"} slot ${slot.label}`}
                >
                  {pendingAction?.type === "toggle" && pendingAction.slotId === slot.id && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  )}
                  <span>{slot.isActive ? "Disable" : "Enable"}</span>
                </Button>

                {/* Deletion button temporarily disabled */}
                {/* <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDeleteSlot(slot.id)}>
                  <Trash2 className="w-4 h-4" />
                </Button> */}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  };

  const isAddingSlot = pendingAction?.type === "add";
  const isRefreshing = pendingAction?.type === "refresh" || refreshingSlots;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent
        className="w-[calc(100%-1rem)] max-w-lg rounded-dialog border border-border bg-card p-5 sm:p-6"
        onCloseAutoFocus={(e) => {
          if (returnFocusRef?.current) {
            e.preventDefault();
            returnFocusRef.current.focus();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-semibold text-foreground">
            Manage Slots — {spaceTitle}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Enable, disable, or add car and bike parking slots.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          {isStale && (
            <div
              role="alert"
              className="rounded-control border border-warning-border bg-warning-surface p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-sm text-foreground"
            >
              <p className="text-xs sm:text-sm leading-relaxed">
                {staleReason === "add"
                  ? "Slot was added, but latest availability could not be refreshed. Controls are paused until updated data loads."
                  : "Slot change was saved, but latest availability could not be refreshed. Controls are paused until updated data loads."}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isRefreshing}
                onClick={handleRetryRefresh}
                className="min-h-[36px] shrink-0 rounded-control gap-1.5"
              >
                {isRefreshing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Refresh Availability</span>
              </Button>
            </div>
          )}

          {slots.length > 0 ? (
            <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
              {renderSlotGroup("Car", <Car className="w-3.5 h-3.5 text-primary" aria-hidden="true" />, carSlots)}
              {renderSlotGroup("Bike", <Bike className="w-3.5 h-3.5 text-primary" aria-hidden="true" />, bikeSlots)}
              {renderSlotGroup("Other", null, otherSlots)}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-6 rounded-control border border-dashed border-border bg-secondary/30">
              No slots configured yet.
            </p>
          )}

          <div className="border-t border-border pt-4 flex gap-2.5 items-end">
            <div className="flex-1 sm:flex-none sm:w-36">
              <label htmlFor="new-slot-type" className="text-xs font-medium text-foreground block mb-1.5">
                New Slot Type
              </label>
              <Select value={newSlotType} onValueChange={setNewSlotType} disabled={controlsLocked}>
                <SelectTrigger id="new-slot-type" className="min-h-[44px] sm:min-h-[40px] rounded-control">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="car">Car</SelectItem>
                  <SelectItem value="bike">Bike</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              disabled={controlsLocked}
              onClick={handleAddSlot}
              aria-label="Add slot"
              className="min-h-[44px] sm:min-h-[40px] px-4 rounded-control gap-1.5"
            >
              {isAddingSlot ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4" aria-hidden="true" />
              )}
              <span>Add Slot</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SlotManagementDialog;