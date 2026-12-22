import { useState } from "react";
import { AlertTriangle, Banknote, CheckCircle2, ChevronRight, Clock, Pencil, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import Pagination from "@/components/Pagination";
import SettlementItemsDialog from "@/components/host/payouts/SettlementItemsDialog";
import { useHostPayoutAccount, useHostPayoutSummary, useHostSettlements } from "@/hooks/useHostPayout";
import { getErrorMessage } from "@/services/api";
import { PayoutStatus, humanizeStatus } from "@/constants/statuses";
import { formatPlainDate, formatUtcDateIst } from "@/lib/time";
import type { HostPayoutSettlement } from "@/types/hostPayout";

interface PayoutsTabProps {
  onOpenAccountForm: () => void;
}

const formatRupees = (n: number) =>
  `₹${Number(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const STATUS_META: Record<PayoutStatus, { label: string; Icon: typeof Clock; cls: string }> = {
  [PayoutStatus.pending]: { label: "Pending", Icon: Clock, cls: "bg-warning-surface text-warning border-warning-border" },
  [PayoutStatus.onhold]: { label: "On hold", Icon: AlertTriangle, cls: "bg-warning-surface text-warning border-warning font-semibold" },
  [PayoutStatus.paid]: { label: "Paid", Icon: CheckCircle2, cls: "bg-success-surface text-success border-success-border" },
};

const RetryBox = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <div role="alert" className="bg-danger-surface border border-danger-border rounded-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <p className="text-sm text-danger">{message}</p>
    <Button type="button" variant="outline" size="sm" onClick={onRetry} className="min-h-[44px] gap-2 shrink-0">
      <RefreshCw className="w-4 h-4" aria-hidden="true" />Retry
    </Button>
  </div>
);

const PayoutsTab = ({ onOpenAccountForm }: PayoutsTabProps) => {
  const [page, setPage] = useState(1);
  const [selectedSettlement, setSelectedSettlement] = useState<HostPayoutSettlement | null>(null);
  const summaryQuery = useHostPayoutSummary(true);
  const accountQuery = useHostPayoutAccount(true);
  const settlementsQuery = useHostSettlements(page, true);

  const summary = summaryQuery.data;
  const account = accountQuery.data;
  const settlements = settlementsQuery.data?.items ?? [];
  const totalCount = settlementsQuery.data?.totalCount ?? 0;
  const pageSize = settlementsQuery.data?.pageSize ?? 20;
  const totalPages = pageSize > 0 ? Math.max(1, Math.ceil(totalCount / pageSize)) : 1;
  const delayDays = summary?.settlementDelayDays ?? 0;
  const delayLabel = `${delayDays} ${delayDays === 1 ? "day" : "days"}`;
  const supportEmail = summary?.supportEmail ?? null;

  return (
    <div className="space-y-6">
      {summaryQuery.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-card skeleton-shimmer" />)}
        </div>
      ) : summaryQuery.isError || !summary ? (
        <RetryBox message={summaryQuery.isError ? getErrorMessage(summaryQuery.error) : "Something went wrong. Please try again."} onRetry={() => summaryQuery.refetch()} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Ready for payout", value: formatRupees(summary.readyAmount), helper: null },
            { label: "Becomes payable", value: formatRupees(summary.upcomingAmount), helper: `${delayLabel} after the booking date` },
            { label: "In a payout", value: formatRupees(summary.inPayoutAmount), helper: null },
            { label: "Paid so far", value: formatRupees(summary.paidTotal), helper: summary.lastPaidAt ? `Last paid ${formatUtcDateIst(summary.lastPaidAt)}` : null },
          ].map((card) => (
            <div key={card.label} className="bg-card border border-border rounded-card p-5 flex flex-col justify-between gap-2">
              <span className="text-sm text-muted-foreground">{card.label}</span>
              <p className="text-2xl font-bold text-foreground tabular-nums">{card.value}</p>
              {card.helper && <p className="text-xs text-muted-foreground">{card.helper}</p>}
            </div>
          ))}
        </div>
      )}

      {accountQuery.isLoading ? (
        <Skeleton className="h-32 rounded-card skeleton-shimmer" />
      ) : accountQuery.isError || !account ? (
        <RetryBox message={accountQuery.isError ? getErrorMessage(accountQuery.error) : "Something went wrong. Please try again."} onRetry={() => accountQuery.refetch()} />
      ) : (
        <div className="bg-card border border-border rounded-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-foreground">Payout details</h3>
              {account.hasAccount && account.updatedAt && (
                <p className="text-xs text-muted-foreground tabular-nums">Saved {formatUtcDateIst(account.updatedAt)}</p>
              )}
            </div>
            <Button type="button" variant={account.hasAccount ? "outline" : "default"} size="sm" onClick={onOpenAccountForm} className="min-h-[44px] px-4 gap-2">
              <Pencil className="w-4 h-4" aria-hidden="true" />
              {account.hasAccount ? "Edit" : "Add payout details"}
            </Button>
          </div>
          {account.hasAccount ? (
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 pt-2 border-t border-border text-sm">
              <div><dt className="text-xs text-muted-foreground">Account holder</dt><dd className="font-medium mt-0.5 break-words">{account.accountHolder ?? "—"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">Account number</dt><dd className="font-medium mt-0.5 font-mono tabular-nums">{account.accountNumberMasked ?? "—"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">IFSC</dt><dd className="font-medium mt-0.5 font-mono tabular-nums">{account.ifsc ?? "—"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">UPI ID</dt><dd className="font-medium mt-0.5 break-all">{account.upiId ?? "—"}</dd></div>
              <div><dt className="text-xs text-muted-foreground">PAN</dt><dd className="font-medium mt-0.5 font-mono tabular-nums">{account.panMasked ?? "—"}</dd></div>
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground pt-2 border-t border-border">No bank account or PAN saved yet.</p>
          )}
        </div>
      )}

      <section className="space-y-4" aria-label="Payout history">
        <h2 className="font-display text-lg font-bold text-foreground">Payouts</h2>
        {settlementsQuery.isLoading ? (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-card skeleton-shimmer" />)}</div>
        ) : settlementsQuery.isError ? (
          <RetryBox message={getErrorMessage(settlementsQuery.error)} onRetry={() => settlementsQuery.refetch()} />
        ) : settlements.length === 0 ? (
          <div className="bg-card border border-border rounded-card p-8 text-center space-y-2">
            <Banknote className="w-6 h-6 text-muted-foreground mx-auto" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">No payouts yet. Earnings become payable {delayLabel} after the booking date</p>
          </div>
        ) : (
          <div className="space-y-3">
            {settlements.map((s) => {
              const meta = STATUS_META[s.status as PayoutStatus] ?? {
                label: humanizeStatus(s.status),
                Icon: Clock,
                cls: "bg-muted text-muted-foreground border-border",
              };
              const statusNote = s.status === PayoutStatus.pending ? "Being prepared"
                : s.status === PayoutStatus.onhold ? (supportEmail ? `On hold. Contact support at ${supportEmail}` : "On hold. Contact support")
                : s.status === PayoutStatus.paid
                  ? [s.paidAt ? `Paid ${formatUtcDateIst(s.paidAt)}` : "Paid", s.paymentMethod, s.paymentReference ? `Ref: ${s.paymentReference}` : null].filter(Boolean).join(" · ")
                  : humanizeStatus(s.status);
              return (
                <button key={s.id} type="button" onClick={() => setSelectedSettlement(s)}
                  className="w-full text-left bg-card rounded-card p-4 sm:p-5 border border-border hover:border-primary/50 hover:bg-secondary/30 transition-colors [transition-duration:150ms] min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <p className="text-sm text-muted-foreground tabular-nums">
                        <span className="font-mono font-bold text-foreground">{s.reference}</span> · {s.linesCount} {s.linesCount === 1 ? "booking" : "bookings"} up to {formatPlainDate(s.throughDate)}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className={`gap-1.5 rounded-status ${meta.cls}`}><meta.Icon className="w-3.5 h-3.5" aria-hidden="true" />{meta.label}</Badge>
                        <span className="text-xs text-muted-foreground tabular-nums">{statusNote}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between lg:justify-end gap-5 text-sm">
                      <div><span className="text-xs text-muted-foreground block">Base</span><span className="tabular-nums">{formatRupees(s.baseTotal)}</span></div>
                      <div><span className="text-xs text-muted-foreground block">Commission</span><span className="tabular-nums">{formatRupees(s.commissionTotal)}</span></div>
                      <div><span className="text-xs text-muted-foreground block">You receive</span><span className="font-bold tabular-nums">{formatRupees(s.payoutTotal)}</span></div>
                      <ChevronRight className="w-5 h-5 text-muted-foreground hidden sm:block" aria-hidden="true" />
                    </div>
                  </div>
                </button>
              );
            })}
            <Pagination currentPage={settlementsQuery.data?.page ?? page} totalPages={totalPages} totalCount={totalCount} pageSize={pageSize} onPageChange={setPage} />
          </div>
        )}
      </section>

      <SettlementItemsDialog settlement={selectedSettlement} supportEmail={supportEmail} onClose={() => setSelectedSettlement(null)} />
    </div>
  );
};

export default PayoutsTab;
