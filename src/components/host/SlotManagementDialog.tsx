import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Car, Bike, Loader2, Plus } from "lucide-react";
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
  onClose: () => void;
  onChanged: () => void; // parent refetches after any add/toggle/delete
}

const SlotManagementDialog = ({ open, spaceId, spaceTitle, slots, onClose, onChanged }: SlotManagementDialogProps) => {
  const [newSlotType, setNewSlotType] = useState("car");
  const [addingSlot, setAddingSlot] = useState(false);

  const handleAddSlot = async () => {
    if (!spaceId) return;
    setAddingSlot(true);
    try {
      const { data } = await api.post("/Host/slot/add", { spaceId, vehicleType: newSlotType });
      toast.success(data.message);
      onChanged();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
    } finally {
      setAddingSlot(false);
    }
  };

  const handleToggleSlot = async (slotId: string) => {
    try {
      await api.patch(`/Host/toggle/slot/${slotId}`);
      onChanged();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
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
                  className="min-h-[36px] sm:min-h-[32px] px-2.5 text-xs rounded-control"
                  onClick={() => handleToggleSlot(slot.id)}
                  aria-label={`${slot.isActive ? "Disable" : "Enable"} slot ${slot.label}`}
                >
                  {slot.isActive ? "Disable" : "Enable"}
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

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="w-[calc(100%-1rem)] max-w-lg rounded-dialog border border-border bg-card p-5 sm:p-6">
        <DialogHeader>
          <DialogTitle className="font-display text-lg font-semibold text-foreground">
            Manage Slots — {spaceTitle}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Enable, disable, or add car and bike parking slots.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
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
              <Select value={newSlotType} onValueChange={setNewSlotType}>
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
              disabled={addingSlot}
              onClick={handleAddSlot}
              aria-label="Add slot"
              className="min-h-[44px] sm:min-h-[40px] px-4 rounded-control gap-1.5"
            >
              {addingSlot ? (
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