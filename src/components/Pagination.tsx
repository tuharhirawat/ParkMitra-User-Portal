import { Button } from "@/components/ui/button";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  totalCount?: number;
  pageSize?: number;
}

// ellipsis represents a gap in the pagination, e.g., 1 ... 5 6 7 ... 10
type PaginationItem = number | "ellipsis";

const Pagination = ({
  currentPage,
  totalPages,
  onPageChange,
  totalCount,
  pageSize,
}: PaginationProps) => {
  const showRange =
    typeof totalCount === "number" &&
    typeof pageSize === "number" &&
    totalCount > 0 &&
    pageSize > 0;

  if (totalPages <= 1 && !showRange) return null;

  const startItem = showRange ? (currentPage - 1) * pageSize! + 1 : 0;
  const endItem = showRange ? Math.min(currentPage * pageSize!, totalCount!) : 0;

  const getPages = (): PaginationItem[] => {
    if (totalPages <= 5) {
      return Array.from({ length: totalPages }, (_, index) => index + 1);
    }

    if (currentPage <= 3) {
      return [1, 2, 3, "ellipsis", totalPages];
    }

    if (currentPage >= totalPages - 2) {
      return [
        1,
        "ellipsis",
        totalPages - 2,
        totalPages - 1,
        totalPages,
      ];
    }

    return [1, "ellipsis", currentPage, "ellipsis", totalPages];
  };

  const pages = getPages();

  return (
    <div className="flex flex-col items-center justify-center gap-2 pt-2">
      {showRange && (
        <p className="text-sm text-muted-foreground tabular-nums">
          Showing {startItem}-{endItem} of {totalCount}
        </p>
      )}

      {(totalPages > 1 || showRange) && (
        <nav
          aria-label="Pagination"
          className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
        >
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            className="min-h-[44px] px-3"
          >
            Previous
          </Button>

          {totalPages > 1 &&
            pages.map((page, index) => {
              if (page === "ellipsis") {
                return (
                  <span
                    key={`ellipsis-${index}`}
                    aria-hidden="true"
                    className="flex min-h-[44px] min-w-[32px] items-center justify-center text-sm text-muted-foreground"
                  >
                    ...
                  </span>
                );
              }

              return (
                <Button
                  key={page}
                  type="button"
                  variant={page === currentPage ? "default" : "outline"}
                  size="sm"
                  onClick={() => onPageChange(page)}
                  className="min-h-[44px] min-w-[44px] p-0 tabular-nums"
                  aria-current={page === currentPage ? "page" : undefined}
                >
                  {page}
                </Button>
              );
            })}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="min-h-[44px] px-3"
          >
            Next
          </Button>
        </nav>
      )}
    </div>
  );
};

export default Pagination;