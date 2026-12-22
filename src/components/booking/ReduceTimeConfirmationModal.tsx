import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/time";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const ReduceTimeConfirmationModal = ({ data, onConfirm, onCancel }: {
  data: any;
  onConfirm: () => void;
  onCancel: () => void;
}) => (
  <Dialog open={true} onOpenChange={(o) => !o && onCancel()}>
    <DialogContent className="w-[calc(100vw-2rem)] max-w-md max-h-[90vh] overflow-y-auto rounded-dialog p-5 sm:p-6">
      <DialogHeader>
        <DialogTitle>
          Reduce Booking Duration?
        </DialogTitle>
      </DialogHeader>

      <div className="space-y-4">
        <div className="bg-warning-surface border border-warning-border p-4 rounded-card space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-warning">
                No Refund Policy
              </p>

              <p className="text-xs text-foreground mt-1 leading-relaxed">
                Reducing unused time does not generate a refund.
              </p>
            </div>
          </div>

          <div className="bg-card border border-warning-border/70 rounded-control p-3 text-sm space-y-2 tabular-nums">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Current duration</span>
              <strong className="font-semibold text-foreground">
                {formatDuration(data.booking.durationMinutes)}
              </strong>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">New duration</span>
              <strong className="font-semibold text-foreground">
                {formatDuration(data.newDuration)}
              </strong>
            </div>

            <div className="flex items-center justify-between gap-3 text-warning font-semibold border-t border-warning-border/60 pt-2">
              <span>Time being reduced</span>
              <span>
                - {formatDuration(data.reducedMinutes)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-2">
          <Button
            variant="outline"
            onClick={onCancel}
            className="flex-1 min-h-[44px] sm:min-h-[40px]"
          >
            Keep Current Booking
          </Button>

          <Button
            onClick={onConfirm}
            className="flex-1 min-h-[44px] sm:min-h-[40px]"
          >
            Reduce & Continue
          </Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>
);

export default ReduceTimeConfirmationModal;