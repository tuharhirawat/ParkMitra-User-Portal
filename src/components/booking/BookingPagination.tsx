import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BookingPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const BookingPagination = ({
  page,
  totalPages,
  onPageChange,
}: BookingPaginationProps) => {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Booking pages" className="flex items-center justify-center gap-3 pt-5">
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Previous page"
        className="min-w-[44px] min-h-[44px]"
        disabled={page === 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
      >
        <ChevronLeft className="w-4 h-4" aria-hidden="true" />
      </Button>

      <span className="text-sm text-muted-foreground tabular-nums">
        Page {page} of {totalPages}
      </span>

      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label="Next page"
        className="min-w-[44px] min-h-[44px]"
        disabled={page === totalPages}
        onClick={() =>
          onPageChange(Math.min(totalPages, page + 1))
        }
      >
        <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </Button>
    </nav>
  );
};

export default BookingPagination;