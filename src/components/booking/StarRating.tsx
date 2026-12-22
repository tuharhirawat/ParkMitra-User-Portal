import { Star } from "lucide-react";

interface StarRatingProps {
  rating: number;
  readonly?: boolean;
  onChange?: (value: number) => void;
}

export default function StarRating({
  rating,
  readonly = false,
  onChange,
}: StarRatingProps) {
  if (readonly) {
    return (
      <div className="flex gap-1" aria-label={`Rated ${rating} out of 5`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            aria-hidden="true"
            className={`w-4 h-4 ${
              i <= rating
                ? "text-warning fill-warning"
                : "text-muted-foreground/30"
            }`}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="flex gap-1" role="group" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          aria-label={`Rate ${i} out of 5`}
          aria-pressed={i <= rating}
          onClick={() => onChange?.(i)}
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-control hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-colors [transition-duration:140ms]"
        >
          <Star
            aria-hidden="true"
            className={`w-6 h-6 transition-colors [transition-duration:140ms] ${
              i <= rating
                ? "text-warning fill-warning"
                : "text-muted-foreground/40"
            }`}
          />
        </button>
      ))}
    </div>
  );
}