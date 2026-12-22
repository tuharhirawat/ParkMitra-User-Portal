import React from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type TimeWarningDialogProps = {
  open: boolean;
  setTimeWarningOpen: React.Dispatch<React.SetStateAction<boolean>>;
  lastValidTime: string;
  setStartTime: React.Dispatch<React.SetStateAction<string>>;
};

const TimeWarningDialog = ({
  open,
  setTimeWarningOpen,
  lastValidTime,
  setStartTime,
}: TimeWarningDialogProps) => {
  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        if (!open) return;
        setTimeWarningOpen(open);
      }}
    >
      <DialogContent
        className="w-[92vw] max-w-[420px] rounded-dialog p-6 sm:p-7 text-center mx-auto"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <div className="flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-11 h-11 rounded-full bg-warning-surface border border-warning-border text-warning flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" aria-hidden="true" />
          </div>

          <DialogHeader className="w-full space-y-1.5 text-center sm:text-center">
            <DialogTitle className="font-display text-lg sm:text-xl font-semibold text-center leading-snug w-full">
              Booking Not Possible
            </DialogTitle>
          </DialogHeader>

          <p className="text-sm sm:text-[15px] text-muted-foreground leading-relaxed text-center max-w-[320px] mx-auto">
            Start time must be 23:29 or earlier to proceed with booking.
          </p>

          <Button
            type="button"
            className="w-full min-h-[44px] mt-1"
            onClick={() => {
              setStartTime(lastValidTime);
              setTimeWarningOpen(false);
            }}
          >
            Okay
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TimeWarningDialog;