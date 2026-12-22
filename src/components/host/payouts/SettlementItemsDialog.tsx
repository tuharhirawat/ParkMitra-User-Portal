import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import Pagination from "@/components/Pagination";
import { useHostSettlementItems } from "@/hooks/useHostPayout";
import { getErrorMessage } from "@/services/api";
import { PayoutStatus, humanizeStatus } from "@/constants/statuses";
import { formatPlainDate, formatUtcDateIst } from "@/lib/time";
import type { HostPayoutSettlement } from "@/types/hostPayout";

interface SettlementItemsDialogProps {
  settlement: HostPayoutSettlement | null;
  supportEmail: string | null;
  onClose: () => void;
}

const formatRupees = (n: number) =>
  `₹${Number(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const SettlementItemsDialog = ({
  settlement,
  supportEmail,
  onClose,
}: SettlementItemsDialogProps) => {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [settlement?.id]);

  const { data, isLoading, isError, error, refetch } = useHostSettlementItems(
    settlement?.id ?? null,
    page,
    Boolean(settlement),
  );

  const items = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const pageSize = data?.pageSize ?? 20;
  const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(totalCount / pageSize)) : 1;

  const statusText = !settlement
    ? ""
    : settlement.status === PayoutStatus.pending
      ? "Pending — Being prepared"
      : settlement.status === PayoutStatus.onhold
        ? supportEmail
          ? `On hold. Contact support at ${supportEmail}`
          : "On hold. Contact support"
        : settlement.status === PayoutStatus.paid
          ? [
              `Paid ${formatUtcDateIst(settlement.paidAt)}`,
              settlement.paymentMethod,
              settlement.paymentReference ? `Ref: ${settlement.paymentReference}` : null,
            ]
              .filter(Boolean)
              .join(" · ")
          : humanizeStatus(settlement.status);

  return (
    <Dialog open={Boolean(settlement)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-2xl max-h-[88vh] overflow-y-auto rounded-dialog p-5 sm:p-6">
        {settlement && (
          <div className="space-y-4">
            <DialogHeader className="text-left space-y-1">
              <DialogTitle className="font-display text-xl tabular-nums break-all">
                Payout {settlement.reference}
              </DialogTitle>
              <DialogDescription className="tabular-nums">
                {settlement.linesCount} {settlement.linesCount === 1 ? "booking" : "bookings"} up to{" "}
                {formatPlainDate(settlement.throughDate)} · {statusText}
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-3 gap-3 bg-muted/50 rounded-control p-3 border border-border">
              <div>
                <p className="text-xs text-muted-foreground">Base</p>
                <p className="text-sm font-medium tabular-nums">{formatRupees(settlement.baseTotal)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Commission</p>
                <p className="text-sm font-medium tabular-nums">{formatRupees(settlement.commissionTotal)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">You receive</p>
                <p className="text-sm font-bold tabular-nums">{formatRupees(settlement.payoutTotal)}</p>
              </div>
            </div>

            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-control skeleton-shimmer" />
                ))}
              </div>
            ) : isError ? (
              <div role="alert" className="bg-danger-surface border border-danger-border rounded-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-danger">{getErrorMessage(error)}</p>
                <Button type="button" variant="outline" size="sm" onClick={() => refetch()} className="min-h-[44px] gap-2">
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  Retry
                </Button>
              </div>
            ) : items.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No bookings found for this payout.</p>
            ) : (
              <>
                <div role="region" aria-label="Payout booking items" className="border border-border rounded-card overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 border-b border-border text-xs text-muted-foreground">
                      <tr>
                        <th className="text-left font-medium px-3 py-2">Booking</th>
                        <th className="text-left font-medium px-3 py-2">Date</th>
                        <th className="text-left font-medium px-3 py-2">Type</th>
                        <th className="text-right font-medium px-3 py-2">Base</th>
                        <th className="text-right font-medium px-3 py-2">Commission</th>
                        <th className="text-right font-medium px-3 py-2">You receive</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {items.map((item, idx) => (
                        <tr key={`${item.bookingReference}-${idx}`} className="hover:bg-secondary/40 transition-colors [transition-duration:150ms]">
                          <td className="px-3 py-2.5 align-top">
                            <div className="font-mono text-xs font-semibold tabular-nums">{item.bookingReference}</div>
                            <div className="text-xs text-muted-foreground max-w-[180px] truncate">{item.spaceTitle}</div>
                          </td>
                          <td className="px-3 py-2.5 align-top text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                            {formatPlainDate(item.bookingDate)}
                          </td>
                          <td className="px-3 py-2.5 align-top text-xs whitespace-nowrap">
                            {item.paymentType === "reschedule" ? "Time extension" : "Booking"}
                          </td>
                          <td className="px-3 py-2.5 align-top text-right tabular-nums whitespace-nowrap">
                            {formatRupees(item.basePrice)}
                          </td>
                          <td className="px-3 py-2.5 align-top text-right tabular-nums whitespace-nowrap">
                            {formatRupees(item.hostCommission)}
                          </td>
                          <td className="px-3 py-2.5 align-top text-right font-bold tabular-nums whitespace-nowrap">
                            {formatRupees(item.hostPayout)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <Pagination
                  currentPage={data?.page ?? page}
                  totalPages={totalPages}
                  totalCount={totalCount}
                  pageSize={pageSize}
                  onPageChange={setPage}
                />
              </>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default SettlementItemsDialog;
