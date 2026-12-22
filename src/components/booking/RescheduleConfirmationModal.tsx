import React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2, AlertCircle } from "lucide-react";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import { displayTime } from "@/lib/time";
import { RescheduleConfirmation } from "@/types/booking";

const RescheduleConfirmationModal = ({
  confirmation,
  onGraceToggle,
  onConfirm,
  onCancel,
  loading,
}: {
  confirmation: RescheduleConfirmation;
  onGraceToggle: (enabled: boolean) => void;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}) => {
  const payableAmount = confirmation.extraCost;

  const isFreeReschedule = confirmation.type === "reschedule" &&
    confirmation.extraCost === 0 &&
    confirmation.extraMinutes === 0;

  const isReduction = confirmation.type === "reschedule" &&
    confirmation.extraMinutes < 0;

  const confirmButtonLabel = isReduction
    ? "Confirm Reduction"
    : isFreeReschedule
      ? "Confirm"
      : `Confirm & Pay ₹${payableAmount}`;

  const confirmButtonLoadingLabel = isReduction
    ? "Confirming reduction..."
    : isFreeReschedule
      ? "Confirming..."
      : "Processing payment...";

  const infoMessage = isFreeReschedule
    ? "This change is already covered in your existing booking. No additional charges apply for this reschedule."
    : "Proceed to confirm this booking change.";

  return (
    <Dialog open={true} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-[440px] max-h-[90vh] overflow-y-auto p-5 sm:p-6 rounded-dialog pointer-events-auto">
        <DialogHeader>
          <DialogTitle>{confirmation.type === "extend" ? "Extend Booking" : "Reschedule Booking"} - Price Summary</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Original vs Proposed Booking Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {confirmation.originalDate && (
              <div className="bg-muted border border-border p-3 rounded-control space-y-1">
                <p className="text-xs font-semibold text-foreground">Current Booking</p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Date: {format(parseISO(confirmation.originalDate), "MMM d, yyyy")}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  Time: {displayTime(confirmation.originalStartTime ?? null)} – {displayTime(confirmation.originalEndTime ?? null)}
                </p>
              </div>
            )}

            <div
              className={cn(
                "bg-info-surface border border-info-border p-3 rounded-control space-y-1",
                !confirmation.originalDate && "sm:col-span-2",
              )}
            >
              <p className="text-xs font-semibold text-info">New Booking</p>
              <p className="text-xs text-foreground tabular-nums">
                Date: {format(new Date(confirmation.rescheduleDate), "MMM d, yyyy")}
              </p>
              <p className="text-xs text-foreground tabular-nums">
                Time: {displayTime(confirmation.rescheduleStartTime)} – {displayTime(confirmation.rescheduleEndTime)}
              </p>
            </div>
          </div>

          {confirmation.extraMinutes >= 30 && !confirmation.nextHasUsedFreeExtension && confirmation.canUseFreeExtension && (
            <div className="rounded-control border border-border p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">
                    Use Free 10 Min Grace
                  </p>
                  <p className="text-xs text-muted-foreground">
                    One-time free extension
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={confirmation.applyGraceExtension}
                  aria-label="Use Free 10 Min Grace"
                  disabled={confirmation.nextHasUsedFreeExtension}
                  onClick={() =>
                    onGraceToggle(!confirmation.applyGraceExtension)
                  }
                  className={cn(
                    "w-12 h-6 rounded-full relative transition-colors [transition-duration:160ms]",
                    confirmation.applyGraceExtension
                      ? "bg-primary"
                      : "bg-muted border border-input",
                    confirmation.nextHasUsedFreeExtension &&
                    "opacity-50"
                  )}
                >
                  <span
                    className={cn(
                      "absolute left-1 top-1 w-4 h-4 bg-card rounded-full transition-transform [transition-duration:160ms]",
                      confirmation.applyGraceExtension &&
                      "translate-x-6"
                    )}
                  />
                </button>
              </div>
            </div>
          )}

          {/* Duration Change */}
          <div className="border border-border bg-card p-3 rounded-control space-y-1">
            <p className="text-sm font-medium text-foreground">Duration Change</p>
            <p className="text-xs text-muted-foreground tabular-nums">
              Duration change: <span className="font-semibold text-foreground">{confirmation.extraMinutes} minutes</span>
            </p>
            {confirmation.applyGraceExtension ? (
              <p className="text-xs text-success font-medium tabular-nums">
                Free 10 minute grace applied. You will save approximately ₹{confirmation.graceDiscount} on this extension.
              </p>
            ) : (
              <p
                className={cn(
                  "text-xs font-medium",
                  isFreeReschedule
                    ? "text-success"
                    : "text-warning"
                )}
              >
                {infoMessage}
              </p>
            )}
          </div>

          {/* Pricing Breakdown */}
          {confirmation.extraCost > 0 && (
            <div className="bg-warning-surface border border-warning-border p-3 rounded-control space-y-2">
              <div className="flex gap-2">
                <AlertCircle className="w-4 h-4 text-warning flex-shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-medium text-warning">Paid Extension</p>
                  <p className="text-xs text-foreground/80">Additional parking time selected. Extension charge applies.</p>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-warning-border space-y-1">
                <div className="flex justify-between text-xs tabular-nums">
                  <span>Current booking amount:</span>
                  <span className="font-semibold">₹{confirmation.newTotalPrice - confirmation.extraCost}</span>
                </div>

                <div className="space-y-2">
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs tabular-nums">
                      <span>
                        Parking extension ({confirmation.extraMinutes} mins)
                      </span>

                      <span className="font-semibold">
                        ₹{confirmation.parkingExtensionCost}
                      </span>
                    </div>

                    {confirmation.serviceFee > 0 && (
                      <div className="flex justify-between text-xs tabular-nums">
                        <span>Platform fee</span>

                        <span className="font-semibold">
                          ₹{confirmation.serviceFee}
                        </span>
                      </div>
                    )}
                  </div>

                  {confirmation.graceApplied && (
                    <div className="flex justify-between items-start text-xs text-success bg-success-surface border border-success-border rounded-status px-2 py-2 tabular-nums">
                      <span className="pr-3">
                        Estimated extension discount (10 mins)
                      </span>

                      <span className="font-semibold whitespace-nowrap">
                        - ₹{confirmation.graceDiscount}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between text-sm font-bold border-t border-warning-border pt-2 mt-2 tabular-nums">
                  <span>Booking total after extension:</span>
                  <span className="text-warning">₹{confirmation.newTotalPrice}</span>
                </div>
              </div>
            </div>
          )}

          {/* Final Price */}
          {!isReduction && (
            <div className="bg-card border border-border p-3 rounded-control">
              <div className="flex justify-between items-center gap-3">
                <span className="text-base font-display font-semibold text-foreground">
                  {isFreeReschedule
                    ? "Additional Charge:"
                    : "Amount Payable:"
                  }
                </span>
                <span className="text-xl font-bold text-primary tabular-nums">
                  ₹{payableAmount}
                </span>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:grid sm:grid-cols-2 gap-2 pt-1">
            <Button
              variant="outline"
              onClick={onCancel}
              disabled={loading}
              className="flex-1 min-h-[44px] sm:min-h-[40px]"
            >
              Cancel
            </Button>

            <Button
              onClick={onConfirm}
              disabled={loading}
              className="flex-1 min-h-[44px] sm:min-h-[40px] tabular-nums"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                  {confirmButtonLoadingLabel}
                </>
              ) : (
                confirmButtonLabel
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RescheduleConfirmationModal;