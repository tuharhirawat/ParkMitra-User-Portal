import { AlertCircle } from "lucide-react";

interface ActionNoteProps {
  type: "reschedule" | "adjust";
}

const ActionNote = ({ type }: ActionNoteProps) => {
  if (type === "adjust") {
    return (
      <div className="flex items-start gap-2.5 bg-warning-surface border border-warning-border p-3 rounded-control">
        <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs text-foreground leading-relaxed">
          <span className="font-semibold text-warning">Note:</span> This booking is already
          active, so the date and start time can't be changed. You can only
          adjust the end time — extend it if you need more time, or reduce it
          if you're leaving early. Refunds are not applicable.
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5 bg-warning-surface border border-warning-border p-3 rounded-control">
      <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />
      <p className="text-xs text-foreground leading-relaxed">
        <span className="font-semibold text-warning">Note:</span> Future bookings can be
        rescheduled to another available date and time. You can move the
        booking earlier or later, or reduce the duration, as long as the new
        booking time is not in the past. Any eligible refunds will be initiated
        where applicable.
      </p>
    </div>
  );
};

export default ActionNote;