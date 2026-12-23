import { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Space, SpaceCardData } from "@/types/host";
import api, { getErrorMessage } from "@/services/api";
import SummaryCards from "@/components/host/SummaryCards";
import SpaceCardSkeleton from "@/components/SkeletonLoaders/SpaceCardSkeleton";
import SpaceCard from "@/components/host/SpaceCard";
import HostDashboardSpaceOverview from "@/components/host/HostDashboardSpaceOverview";
import PayoutsTab from "@/components/host/payouts/PayoutsTab";
import PayoutAccountForm from "@/components/host/payouts/PayoutAccountForm";
import { useHostPayoutAccount, useHostPayoutSummary, useSaveHostPayoutAccount } from "@/hooks/useHostPayout";
import type { UpsertHostPayoutAccountRequest } from "@/types/hostPayout";
import { HOST_DASHBOARD_PAGE_SIZE } from "@/constants/hostDashboardConstants";
import Pagination from "@/components/Pagination";
import { cn } from "@/lib/utils";

const HostDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState<"spaces" | "payouts">("spaces");
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);

  const [spaces, setSpaces] = useState<Space[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [dashboardSummary, setDashboardSummary] = useState({
    totalSpaces: 0,
    totalBookings: 0,
    totalEarnings: 0,
    averageRating: 0,
  });

  const payoutSummaryQuery = useHostPayoutSummary(Boolean(user));
  const payoutAccountQuery = useHostPayoutAccount(Boolean(user));
  const savePayoutAccount = useSaveHostPayoutAccount();

  const fetchAll = useCallback(async () => {
    if (!user) return;

    setLoading(true);

    try {
      const { data } = await api.get("/Host/dashboard/summary", {
        params: {
          page: currentPage,
          pageSize: HOST_DASHBOARD_PAGE_SIZE,
        },
      });

      setSpaces(data.spaces?.items || []);
      setTotalPages(data.spaces?.totalPages || 1);

      setDashboardSummary({
        totalSpaces: data.totalSpaces || 0,
        totalBookings: data.totalBookings || 0,
        totalEarnings: data.totalEarnings || 0,
        averageRating: data.averageRating || 0,
      });
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [user, currentPage]);

  useEffect(() => {
    if (user) {
      fetchAll();
    }
  }, [user, fetchAll]);

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const spaceCards: SpaceCardData[] = useMemo(
    () =>
      spaces.map((s) => ({
        id: s.id,
        title: s.title,
        address: s.address,
        city: s.city,
        pricePerHour: s.pricePerHour,
        available: s.available,
        rating: Number(s.rating || 0),
        reviewCount: s.reviewCount || 0,
        listingStatus: s.listingStatus,
        imageUrls: s.imageUrls || [],
        activeCount: s.activeNow,
        upcomingCount: s.upcomingCount,
        totalBookings: s.totalBookings,
        earnings: s.earnings,
      })),
    [spaces],
  );

  const selectedSpace = spaces.find((s) => s.id === selectedSpaceId) ?? null;

  const openAccountForm = () => {
    setAccountError(null);
    setAccountDialogOpen(true);
  };

  const handleSaveAccount = async (payload: UpsertHostPayoutAccountRequest) => {
    setAccountError(null);
    try {
      await savePayoutAccount.mutateAsync(payload);
      toast.success("Payout details saved");
      setAccountDialogOpen(false);
    } catch (error: unknown) {
      setAccountError(getErrorMessage(error));
    }
  };

  const tabUnderlineTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 400, damping: 35, mass: 0.7 };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-10 space-y-6">
        <h1 className="font-display text-[30px] leading-tight font-semibold tracking-tight text-foreground">
          Host Dashboard
        </h1>

        {payoutSummaryQuery.data && !payoutSummaryQuery.data.hasPayoutAccount && (
          <div role="status" className="bg-warning-surface border border-warning-border rounded-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <AlertTriangle className="w-5 h-5 text-warning shrink-0" aria-hidden="true" />
              <p className="text-sm font-medium text-foreground">Add your payout details so we can pay you</p>
            </div>
            <Button type="button" size="sm" onClick={openAccountForm} className="min-h-[44px] sm:min-h-[40px] px-4 shrink-0">
              Add payout details
            </Button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="bg-card border border-border rounded-card p-4 sm:p-5 space-y-2.5"
              >
                <div className="h-4 w-24 rounded skeleton-shimmer" />
                <div className="h-8 w-16 rounded-control skeleton-shimmer" />
              </div>
            ))}
          </div>
        ) : (
          <SummaryCards
            listingsCount={dashboardSummary.totalSpaces}
            totalBookings={dashboardSummary.totalBookings}
            totalEarnings={dashboardSummary.totalEarnings}
            avgRating={
              dashboardSummary.totalSpaces > 0
                ? dashboardSummary.averageRating.toFixed(1)
                : "N/A"
            }
          />
        )}

        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as "spaces" | "payouts")}
          className="space-y-5"
        >
          <TabsList className="w-full justify-start overflow-x-auto overflow-y-hidden flex-nowrap h-auto p-0 bg-transparent rounded-none border-b border-border gap-1">
            {(
              [
                { value: "spaces", label: "My Spaces" },
                { value: "payouts", label: "Payouts" },
              ] as const
            ).map((tab) => {
              const isSelected = activeTab === tab.value;
              return (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className={cn(
                    "relative whitespace-nowrap shrink-0 min-h-[44px] px-4 py-2.5 rounded-none bg-transparent text-sm font-medium transition-colors [transition-duration:200ms] ease-oxford",
                    "data-[state=active]:bg-transparent data-[state=active]:shadow-none focus-visible:ring-inset",
                    "text-muted-foreground hover:text-foreground data-[state=active]:text-primary data-[state=active]:font-semibold",
                  )}
                >
                  <span>{tab.label}</span>
                  {isSelected && (
                    <motion.span
                      layoutId="host-dashboard-tab-underline"
                      transition={tabUnderlineTransition}
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[2px] bg-primary"
                    />
                  )}
                </TabsTrigger>
              );
            })}
          </TabsList>

          <TabsContent value="spaces" className="mt-0 focus-visible:outline-none">
            {selectedSpace ? (
              <HostDashboardSpaceOverview
                space={selectedSpace}
                onBack={() => setSelectedSpaceId(null)}
                onChanged={fetchAll}
              />
            ) : loading ? (
              <div className="space-y-4">
                <h2 className="font-display font-semibold text-foreground text-lg">
                  My Spaces
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <SpaceCardSkeleton key={i} />
                  ))}
                </div>
              </div>
            ) : spaceCards.length === 0 ? (
              <div className="bg-card border border-border rounded-card text-center py-14 px-6 space-y-4">
                <p className="text-muted-foreground text-base">
                  You haven't listed any parking spaces yet.
                </p>

                <Button
                  onClick={() => navigate("/host/host-listing")}
                  className="min-h-[44px]"
                >
                  List Your First Space
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <h2 className="font-display font-semibold text-foreground text-lg">
                  My Spaces
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                  {spaceCards.map((spaceCard) => (
                    <SpaceCard
                      key={spaceCard.id}
                      space={spaceCard}
                      onSelect={setSelectedSpaceId}
                    />
                  ))}
                </div>

                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </TabsContent>

          <TabsContent value="payouts" className="mt-0 focus-visible:outline-none">
            <PayoutsTab onOpenAccountForm={openAccountForm} />
          </TabsContent>
        </Tabs>

        <Dialog open={accountDialogOpen} onOpenChange={(open) => { setAccountDialogOpen(open); if (!open) setAccountError(null); }}>
          <DialogContent className="w-[calc(100vw-2rem)] max-w-lg max-h-[88vh] overflow-y-auto rounded-dialog p-5 sm:p-6">
            <DialogHeader>
              <DialogTitle className="font-display text-xl font-semibold">
                {payoutAccountQuery.data?.hasAccount ? "Edit Payout Details" : "Add Payout Details"}
              </DialogTitle>
              <DialogDescription>
                {payoutAccountQuery.data?.hasAccount
                  ? "Update your bank account, IFSC, UPI ID, or PAN for host settlements."
                  : "Add your bank account and PAN so we can transfer your parking earnings."}
              </DialogDescription>
            </DialogHeader>
            {accountDialogOpen && (
              <PayoutAccountForm
                existingAccount={payoutAccountQuery.data}
                mode="dashboard"
                isSubmitting={savePayoutAccount.isPending}
                serverError={accountError}
                onSubmit={handleSaveAccount}
                onCancel={() => setAccountDialogOpen(false)}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default HostDashboard;