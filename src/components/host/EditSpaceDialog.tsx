import { useEffect, useState, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import api, { getErrorMessage } from "@/services/api";
import { featureOptions } from "@/lib/hostDashboardHelpers";
import { Space, FieldCooldown } from "@/types/host";
import LocationPickerDialog from "@/components/LocationPickerDialog";

interface EditSpaceDialogProps {
  space: Space | null;
  onClose: () => void;
  onSaved: () => void;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
}

const EditSpaceDialog = ({ space, onClose, onSaved, returnFocusRef }: EditSpaceDialogProps) => {
  const [editingSpace, setEditingSpace] = useState<Space | null>(space);
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    address?: string;
    features?: string;
    pricePerHour?: string;
    pricePerDay?: string;
  }>({});

  const [savingEdit, setSavingEdit] = useState(false);

  const [mapOpen, setMapOpen] = useState(false);
  const [pendingLocation, setPendingLocation] = useState<any>(null);
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);

  useEffect(() => {
    setEditingSpace(space);
    setFieldErrors({});
  }, [space]);

  const isReadOnlyView = editingSpace?.listingStatus === "pending";
  const dialogTitle = isReadOnlyView ? "View Space" : "Edit Space";
  const readOnlyProps = { readOnly: isReadOnlyView };

  const getCooldownMessage = (cooldown?: FieldCooldown) => {
    if (!cooldown?.isActive) return null;

    const unit = cooldown.daysRemaining === 1 ? "day" : "days";

    return `Can be changed in ${cooldown.daysRemaining} ${unit}`;
  };

  const updateField = <K extends keyof Space>(
    field: K, value: Space[K]
  ) => {
    if (!editingSpace || isReadOnlyView) return;

    setEditingSpace((prev) =>
      prev
        ? {
          ...prev,
          [field]: value,
        }
        : prev
    );

    if (field in fieldErrors) {
      setFieldErrors((prev) => ({
        ...prev,
        [field]: undefined,
      }));
    }
  };

  const handleFeatureToggle = (feature: string) => {
    if (!editingSpace || isReadOnlyView) return;

    const updated = editingSpace.features?.includes(feature)
      ? editingSpace.features.filter(x => x !== feature)
      : [...(editingSpace.features || []), feature];

    setEditingSpace({
      ...editingSpace,
      features: updated,
    });

    setFieldErrors((prev) => ({
      ...prev,
      features: undefined,
    }));
  };

  const handleAddressClick = () => {
    if (
      isReadOnlyView ||
      !editingSpace ||
      editingSpace.addressCooldown?.isActive
    ) {
      return;
    }

    setPendingLocation(
      editingSpace.lat && editingSpace.lng
        ? {
          lat: editingSpace.lat,
          lng: editingSpace.lng,
          address: editingSpace.address,
        }
        : null
    );

    setMapOpen(true);

    setFieldErrors((prev) => ({
      ...prev,
      address: undefined,
    }));
  };

  const handleConfirmLocation = () => {
    if (!pendingLocation || !editingSpace) return;

    setEditingSpace({
      ...editingSpace,
      address: pendingLocation.address,
      lat: pendingLocation.lat,
      lng: pendingLocation.lng,
    });

    setMapOpen(false);
  };

  const hasChanges = () => {
    if (!editingSpace || !space) return false;

    return (
      editingSpace.title.trim() !== space.title.trim() ||
      editingSpace.address.trim() !== space.address.trim() ||
      editingSpace.lat !== space.lat ||
      editingSpace.lng !== space.lng ||
      editingSpace.pricePerHour !== space.pricePerHour ||
      editingSpace.pricePerDay !== space.pricePerDay ||
      (editingSpace.description || "") !== (space.description || "") ||
      JSON.stringify(editingSpace.features || []) !==
      JSON.stringify(space.features || [])
    );
  };

  const handleSave = async () => {
    if (!editingSpace) return;

    if (!hasChanges()) {
      toast.info("No changes made");
      return;
    }

    setSavingEdit(true);

    try {
      const { data } = await api.put(
        `/ParkingSpace/host/${editingSpace.id}/details/update`,
        {
          title: editingSpace.title,
          address: editingSpace.address,
          lat: editingSpace.lat,
          lng: editingSpace.lng,
          pricePerHour: editingSpace.pricePerHour,
          pricePerDay: editingSpace.pricePerDay,
          description: editingSpace.description,
          features: editingSpace.features,
        }
      );

      toast.success(data.message);
      onSaved();
    } catch (err: unknown) {
      const resp = (err as { response?: { data?: { fieldErrors?: typeof fieldErrors } } })?.response?.data;

      if (resp?.fieldErrors) {
        setFieldErrors(resp.fieldErrors);
      } else {
        toast.error(getErrorMessage(err));
      }
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <>
      <Dialog
        open={!!editingSpace}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent
          className="w-[calc(100%-1rem)] max-w-[700px] max-h-[85dvh] p-0 overflow-hidden flex flex-col rounded-dialog border border-border bg-card"
          onCloseAutoFocus={(e) => {
            if (returnFocusRef?.current) {
              e.preventDefault();
              returnFocusRef.current.focus();
            }
          }}
        >
          <DialogHeader className="px-5 pt-5 pb-4 border-b border-border">
            <DialogTitle className="font-display text-lg font-semibold text-foreground">
              {dialogTitle}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {isReadOnlyView
                ? "Review submitted details for this pending listing."
                : "Update your listing details, rates, and amenities."}
            </DialogDescription>
          </DialogHeader>

          {editingSpace && (
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-5 space-y-6">
              {/* Location & Title */}
              <div className="space-y-4">
                <div className="space-y-1.5 min-w-0">
                  <label className="text-xs font-medium text-foreground">
                    Listing Title
                  </label>

                  <Input
                    className="min-h-[44px] sm:min-h-[38px] rounded-control w-full text-sm"
                    value={editingSpace.title}
                    onChange={(e) => updateField("title", e.target.value)}
                    placeholder="e.g. Kalki's 2nd space"
                    {...readOnlyProps}
                    disabled={
                      isReadOnlyView ||
                      editingSpace.titleCooldown?.isActive
                    }
                  />

                  {editingSpace.titleCooldown?.isActive && (
                    <p className="text-xs font-medium text-warning">{getCooldownMessage(editingSpace.titleCooldown)}</p>
                  )}

                  {fieldErrors.title && <p className="text-xs font-medium text-danger">{fieldErrors.title}</p>}
                </div>

                <div className="space-y-2.5 min-w-0">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5 min-w-0">
                      <label className="text-xs font-medium text-foreground">State</label>
                      <Input className="min-h-[44px] sm:min-h-[38px] rounded-control w-full text-sm" value={editingSpace.state} disabled readOnly />
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <label className="text-xs font-medium text-foreground">City</label>
                      <Input className="min-h-[44px] sm:min-h-[38px] rounded-control w-full text-sm" value={editingSpace.city} disabled readOnly />
                    </div>
                  </div>
                  <div className="rounded-control border border-warning-border bg-warning-surface p-3 text-sm text-foreground">
                    <p>
                      <span className="font-semibold text-warning">
                        State and city cannot be changed once confirmed.
                      </span>{" "}
                      If the Space has been shifted to a different state or city, please apply for a new Space.
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 min-w-0">
                  <label className="text-xs font-medium text-foreground">
                    Address
                  </label>

                  <Input
                    className={`min-h-[44px] sm:min-h-[38px] rounded-control w-full text-sm truncate ${editingSpace.addressCooldown?.isActive
                      ? "cursor-not-allowed"
                      : "cursor-pointer"
                      }`}
                    value={editingSpace.address}
                    onClick={handleAddressClick}
                    disabled={editingSpace.addressCooldown?.isActive}
                    readOnly
                  />

                  {editingSpace.addressCooldown?.isActive && (
                    <p className="text-xs font-medium text-warning">
                      {getCooldownMessage(editingSpace.addressCooldown)}
                    </p>
                  )}

                  {fieldErrors.address && (
                    <p className="text-xs font-medium text-danger">
                      {fieldErrors.address}
                    </p>
                  )}
                </div>
              </div>

              {/* Rates */}
              <div className="border-t border-border pt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 min-w-0">
                  <label className="text-xs font-medium text-foreground">
                    Price / Hour (₹)
                  </label>

                  <Input
                    className="min-h-[44px] sm:min-h-[38px] rounded-control w-full text-sm tabular-nums"
                    type="number"
                    value={editingSpace.pricePerHour}
                    onChange={(e) => updateField("pricePerHour", Number(e.target.value))}
                    placeholder="e.g. 40"
                    {...readOnlyProps}
                    disabled={
                      isReadOnlyView ||
                      editingSpace.pricePerHourCooldown?.isActive
                    }
                  />

                  {editingSpace.pricePerHourCooldown?.isActive && (
                    <p className="text-xs font-medium text-warning">
                      {getCooldownMessage(editingSpace.pricePerHourCooldown)}
                    </p>
                  )}

                  {fieldErrors.pricePerHour && (
                    <p className="text-xs font-medium text-danger">
                      {fieldErrors.pricePerHour}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 min-w-0">
                  <label className="text-xs font-medium text-foreground">
                    Price / Day (₹)
                  </label>

                  <Input
                    className="min-h-[44px] sm:min-h-[38px] rounded-control w-full text-sm tabular-nums"
                    type="number"
                    value={editingSpace.pricePerDay || ""}
                    onChange={(e) =>
                      updateField(
                        "pricePerDay", e.target.value ? Number(e.target.value) : null
                      )
                    }
                    placeholder="Optional"
                    {...readOnlyProps}
                    disabled={
                      isReadOnlyView ||
                      editingSpace.pricePerDayCooldown?.isActive
                    }
                  />

                  {editingSpace.pricePerDayCooldown?.isActive && (
                    <p className="text-xs font-medium text-warning">
                      {getCooldownMessage(editingSpace.pricePerDayCooldown)}
                    </p>
                  )}

                  {fieldErrors.pricePerDay && (
                    <p className="text-xs font-medium text-danger">
                      {fieldErrors.pricePerDay}
                    </p>
                  )}
                </div>
              </div>

              {/* Description & Features */}
              <div className="border-t border-border pt-5 space-y-5">
                <div className="space-y-1.5 min-w-0">
                  <label className="text-xs font-medium text-foreground">Description</label>

                  <Textarea
                    className="min-h-[96px] rounded-control w-full resize-y text-sm"
                    value={editingSpace.description || ""}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Describe your parking space"
                    {...readOnlyProps}
                  />
                </div>

                <div className="space-y-2 min-w-0">
                  <label className="text-xs font-medium text-foreground">Features</label>

                  <div className="flex flex-wrap gap-2">
                    {featureOptions.map((feature) => (
                      <Button
                        key={feature}
                        type="button"
                        className="min-h-[38px] sm:min-h-[34px] px-3 text-xs whitespace-nowrap rounded-control"
                        size="sm"
                        variant={
                          editingSpace.features?.includes(feature)
                            ? "default"
                            : "outline"
                        }
                        onClick={() => handleFeatureToggle(feature)}
                        disabled={
                          isReadOnlyView ||
                          editingSpace.featuresCooldown?.isActive
                        }
                      >
                        {feature}
                      </Button>
                    ))}
                  </div>

                  {editingSpace.featuresCooldown?.isActive && (
                    <p className="text-xs font-medium text-warning">
                      {getCooldownMessage(editingSpace.featuresCooldown)}
                    </p>
                  )}

                  {fieldErrors.features && <p className="text-xs font-medium text-danger">{fieldErrors.features}</p>}
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          {!isReadOnlyView && editingSpace && (
            <div className="border-t border-border bg-card px-5 py-4">
              <Button
                className="min-h-[44px] sm:min-h-[40px] w-full text-sm rounded-control"
                disabled={savingEdit}
                onClick={handleSave}
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <LocationPickerDialog
        open={mapOpen}
        pendingLocation={pendingLocation}
        isFetchingLocation={isFetchingLocation}
        onOpenChange={(open) => {
          setMapOpen(open);

          if (!open) {
            setPendingLocation(null);
          }
        }}
        onLoadingChange={setIsFetchingLocation}
        onSelect={setPendingLocation}
        onConfirm={handleConfirmLocation}
        contentClassName="w-[calc(100%-1rem)] max-w-xl rounded-dialog border border-border bg-card p-5"
      />
    </>
  );
};

export default EditSpaceDialog;