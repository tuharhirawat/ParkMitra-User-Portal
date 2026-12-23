import { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface HostSpacesCountSummaryCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  iconClassName?: string;
  hoverClassName?: string;
  count?: number;
  isAction?: boolean;
  onClick: () => void;
}

const HostSpacesCountSummaryCard = ({
  title,
  description,
  icon: Icon,
  iconClassName = "text-primary",
  hoverClassName = "hover:border-primary/60",
  count,
  isAction = false,
  onClick,
}: HostSpacesCountSummaryCardProps) => (
  <Card
    role="button"
    tabIndex={0}
    onClick={onClick}
    onKeyDown={(e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onClick();
      }
    }}
    className={`cursor-pointer group rounded-card border transition-[border-color,background-color,box-shadow,transform] duration-200 ease-oxford hover-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background min-h-[148px] ${
      isAction
        ? "bg-accent/55 border-dashed border-primary/40 hover:bg-accent hover:border-primary"
        : `bg-card border-border ${hoverClassName} hover:card-shadow-hover`
    }`}
  >
    <CardContent className="h-full p-5 sm:p-6 flex flex-col justify-between gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-base sm:text-lg font-semibold text-foreground leading-snug">
            {title}
          </p>
          <p className="text-muted-foreground text-sm mt-1 leading-snug">
            {description}
          </p>
        </div>

        <span
          className={`shrink-0 flex h-10 w-10 items-center justify-center rounded-media border border-border/70 bg-background/70 transition-transform duration-200 ease-oxford group-hover:scale-105 ${iconClassName}`}
          aria-hidden="true"
        >
          <Icon className="w-5 h-5" />
        </span>
      </div>

      {count !== undefined ? (
        <div className="font-display text-2xl font-semibold tabular-nums text-foreground">
          {count}
        </div>
      ) : (
        <div className="text-sm font-medium text-primary">
          Start a new listing →
        </div>
      )}
    </CardContent>
  </Card>
);

export default HostSpacesCountSummaryCard;