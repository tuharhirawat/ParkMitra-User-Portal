import React from "react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ActionNote from "./ActionNote";
import type { Booking } from "@/types/booking";
import { MAX_DAY_MINUTES } from "@/constants/bookingConstants";
import { STEP_DURATION } from "@/constants/spaceDetailsConstants";
import { clampDurationToStart } from "@/lib/bookingHelpers";
import {
  toMinutes,
  validatePastTime,
  addMinutesToTime,
  isTodayInTimezone,
  getCurrentTime,
  getAppToday,
} from "@/lib/time";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import DurationStepper from "../DurationStepper";
import { RescheduleTimeSlot } from "@/viewTypes/bookingUi";
import { parseISO } from "date-fns";
import { toast } from "sonner";

interface RescheduleBookingDialogProps {
  open: boolean;
  rescheduleBooking?: Booking;
  rescheduleSlot: RescheduleTimeSlot;
  setRescheduleMinutes: React.Dispatch<React.SetStateAction<number>>;
  onClose: () => void;
  prepareRescheduleConfirmation: (booking: Booking) => void;
  setRescheduleSlot: React.Dispatch<React.SetStateAction<RescheduleTimeSlot>>;
};

const RescheduleBookingDialog = ({
  open,
  rescheduleBooking,
  rescheduleSlot,
  setRescheduleSlot,
  setRescheduleMinutes,
  onClose,
  prepareRescheduleConfirmation,
}: RescheduleBookingDialogProps) => {
  const { date: rescheduleDate, startTime: rescheduleStartTime, minutes: rescheduleMinutes } = rescheduleSlot;
  const spaceTimezone = rescheduleBooking?.spaceTimezone;
  const lockStartAndDate = rescheduleBooking?.computedStatus?.toLowerCase() === "active";

  const canIncreaseReschedule = (startTime: string) =>
    toMinutes(startTime) + rescheduleMinutes + STEP_DURATION <= MAX_DAY_MINUTES;

  const canDecreaseReschedule = () => {
    if (rescheduleMinutes <= STEP_DURATION) return false;

    if (lockStartAndDate) {
      const proposedEnd = toMinutes(rescheduleStartTime) + (rescheduleMinutes - STEP_DURATION);
      const nowMinutes = toMinutes(getCurrentTime(spaceTimezone));
      return proposedEnd > nowMinutes + STEP_DURATION;
    }

    return true;
  };

  const handleRescheduleDateChange = (value: string) => {
    if (!value) return;

    const pickedDate = parseISO(value);
    const today = getAppToday(spaceTimezone);

    const selectedDate = new Date(pickedDate);
    selectedDate.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      toast.error("Past dates are not allowed");

      setRescheduleSlot((slot) => ({
        ...slot,
        date: getAppToday(spaceTimezone),
        startTime:
          !slot.startTime ||
            !validatePastTime(
              slot.startTime,
              getAppToday(spaceTimezone),
              spaceTimezone
            )
            ? getCurrentTime(spaceTimezone)
            : slot.startTime,
      }));

      return;
    }

    setRescheduleSlot((slot) => ({
      ...slot,
      date: pickedDate,
      startTime:
        isTodayInTimezone(pickedDate, spaceTimezone) &&
          (!slot.startTime ||
            !validatePastTime(
              slot.startTime,
              pickedDate,
              spaceTimezone
            ))
          ? getCurrentTime(spaceTimezone)
          : slot.startTime,
    }));
  };

  const handleRescheduleTimeChange = (value: string) => {
    if (!validatePastTime(value, rescheduleDate, spaceTimezone)) {
      toast.error("Past time not allowed");
      return;
    }

    setRescheduleSlot((slot) => ({
      ...slot,
      startTime: value,
      minutes: clampDurationToStart(value, slot.minutes),
    }));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <DialogContent className="w-[calc(100vw-2rem)] max-w-lg max-h-[90vh] overflow-y-auto rounded-dialog p-5 sm:p-6">
        <DialogHeader>
          <DialogTitle>
            {lockStartAndDate ? "Adjust Booking Time" : "Reschedule Booking"}
          </DialogTitle>
        </DialogHeader>

        {rescheduleBooking && (
          <div className="bg-muted/70 border border-border rounded-control px-3.5 py-2.5 text-xs space-y-1">
            <p className="font-semibold text-foreground">Current Booking</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground tabular-nums">
              {rescheduleBooking.bookingDate && (
                <span>
                  {format(parseISO(rescheduleBooking.bookingDate), "MMM d, yyyy")}
                </span>
              )}
              <span>
                {(rescheduleBooking.startTime || "").slice(0, 5)} –{" "}
                {(rescheduleBooking.endTime || "").slice(0, 5)}
              </span>
              <span>{rescheduleBooking.durationMinutes} mins</span>
            </div>
          </div>
        )}

        <ActionNote type={lockStartAndDate ? "adjust" : "reschedule"} />

        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="reschedule-date" className="text-sm font-medium text-foreground block mb-1.5">
                Booking Date
              </label>

              <Input
                id="reschedule-date"
                type="date"
                className="min-h-[44px] sm:min-h-[40px] bg-card"
                disabled={lockStartAndDate}
                value={rescheduleDate ? format(rescheduleDate, "yyyy-MM-dd") : ""}
                min={format(getAppToday(spaceTimezone), "yyyy-MM-dd")}
                onChange={(e) => {
                  if (!lockStartAndDate) handleRescheduleDateChange(e.target.value);
                }}
              />

              <p className="text-xs text-muted-foreground mt-1">
                {lockStartAndDate ? "Active booking — date is fixed" : "Select same or future date"}
              </p>
            </div>

            <div>
              <label htmlFor="reschedule-start-time" className="text-sm font-medium text-foreground block mb-1.5">
                Start Time
              </label>
              <Input
                id="reschedule-start-time"
                type="time"
                className="min-h-[44px] sm:min-h-[40px] bg-card"
                disabled={lockStartAndDate}
                value={rescheduleStartTime}
                min={
                  isTodayInTimezone(rescheduleDate, spaceTimezone)
                    ? getCurrentTime(spaceTimezone)
                    : undefined
                }
                onChange={(e) => {
                  if (!lockStartAndDate) handleRescheduleTimeChange(e.target.value);
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-start">
            <div>
              <label className="text-sm font-medium text-foreground block mb-1.5">Duration</label>
              <DurationStepper
                minutes={rescheduleMinutes}
                canDecrease={canDecreaseReschedule()}
                canIncrease={canIncreaseReschedule(rescheduleStartTime)}
                onDecrease={() => setRescheduleMinutes(v => v - STEP_DURATION)}
                onIncrease={() => setRescheduleMinutes(v => v + STEP_DURATION)}
                subtext={`${rescheduleStartTime} → ${addMinutesToTime(rescheduleStartTime, rescheduleMinutes, MAX_DAY_MINUTES)}`}
              />
            </div>

            <div className="sm:w-28">
              <label htmlFor="reschedule-end-time" className="text-sm font-medium text-foreground block mb-1.5">
                End Time
              </label>
              <Input
                id="reschedule-end-time"
                readOnly
                value={addMinutesToTime(rescheduleStartTime, rescheduleMinutes, MAX_DAY_MINUTES)}
                className="min-h-[44px] sm:min-h-[58px] bg-muted text-foreground text-center font-medium tabular-nums cursor-not-allowed"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-border/70">
            <Button
              variant="outline"
              className="min-h-[44px] sm:min-h-[40px]"
              onClick={onClose}
            >
              Cancel
            </Button>

            <Button
              className="min-h-[44px] sm:min-h-[40px]"
              onClick={() => {
                if (!rescheduleBooking) return;
                prepareRescheduleConfirmation(rescheduleBooking);
              }}
            >
              Check Price & Availability
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RescheduleBookingDialog;