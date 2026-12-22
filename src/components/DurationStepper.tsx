import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

type DurationStepperProps = {
  minutes: number;
  canDecrease: boolean;
  canIncrease: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
  subtext?: string;
};

const DurationStepper = ({
  minutes,
  canDecrease,
  canIncrease,
  onDecrease,
  onIncrease,
  subtext,
}: DurationStepperProps) => (
  <div className="flex items-center justify-between gap-2 bg-background/60 border border-input rounded-control p-1.5">
    <button
      type="button"
      onClick={onDecrease}
      disabled={!canDecrease}
      aria-label="Decrease duration"
      className={cn(
        "w-11 h-11 rounded-control border border-border bg-card text-foreground flex items-center justify-center shrink-0 transition-[background-color,border-color,transform] [transition-duration:140ms] ease-oxford hover:bg-accent hover:border-primary/40 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
        !canDecrease && "opacity-40 cursor-not-allowed hover:bg-card hover:border-border active:scale-100",
      )}
    >
      <Minus className="w-4 h-4" aria-hidden="true" />
    </button>

    <div className="text-center min-w-0 px-2">
      <p className="text-[15px] sm:text-base font-semibold text-foreground tabular-nums leading-tight">
        {minutes} mins
      </p>
      {subtext && (
        <p className="text-xs text-muted-foreground tabular-nums mt-0.5 truncate">
          {subtext}
        </p>
      )}
    </div>

    <button
      type="button"
      onClick={onIncrease}
      disabled={!canIncrease}
      aria-label="Increase duration"
      className={cn(
        "w-11 h-11 rounded-control border border-border bg-card text-foreground flex items-center justify-center shrink-0 transition-[background-color,border-color,transform] [transition-duration:140ms] ease-oxford hover:bg-accent hover:border-primary/40 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
        !canIncrease && "opacity-40 cursor-not-allowed hover:bg-card hover:border-border active:scale-100",
      )}
    >
      <Plus className="w-4 h-4" aria-hidden="true" />
    </button>
  </div>
);

export default DurationStepper;