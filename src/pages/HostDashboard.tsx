import { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Space, SpaceCardData } from "@/types/host";
import api from "@/services/api";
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

const HostDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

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
    } catch {
      toast.error("Failed to load dashboard");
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
      const msg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setAccountError(msg || "Could not save payout details. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 space-y-6">
        <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground">
          Host Dashboard
        </h1>

        {payoutSummaryQuery.data && !payoutSummaryQuery.data.hasPayoutAccount && (
          <div role="status" className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <p className="text-sm font-medium text-foreground">Add your payout details so we can pay you</p>
            </div>
            <Button type="button" size="sm" onClick={openAccountForm} className="min-h-[44px] px-4 shrink-0">
              Add payout details
            </Button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="bg-card rounded-2xl p-5 card-shadow animate-pulse space-y-2"
              >
                <div className="h-3 w-16 rounded bg-muted" />
                <div className="h-6 w-10 rounded bg-muted" />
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
          className="space-y-6"
        >
          <TabsList className="w-full sm:w-auto justify-start overflow-x-auto flex-nowrap h-auto p-1">
            <TabsTrigger
              value="spaces"
              className="whitespace-nowrap min-h-[40px] px-4"
            >
              My Spaces
            </TabsTrigger>
            <TabsTrigger
              value="payouts"
              className="whitespace-nowrap min-h-[40px] px-4"
            >
              Payouts
            </TabsTrigger>
          </TabsList>

          <TabsContent value="spaces" className="mt-0">
            {selectedSpace ? (
              <HostDashboardSpaceOverview
                space={selectedSpace}
                onBack={() => setSelectedSpaceId(null)}
                onChanged={fetchAll}
                onOpenPayoutAccountForm={openAccountForm}
              />
            ) : loading ? (
              <div className="space-y-4">
                <h2 className="font-semibold text-foreground text-lg">
                  My Spaces
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <SpaceCardSkeleton key={i} />
                  ))}
                </div>
              </div>
            ) : spaceCards.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-muted-foreground text-lg mb-4">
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
                <h2 className="font-semibold text-foreground text-lg">
                  My Spaces
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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

          <TabsContent value="payouts" className="mt-0">
            <PayoutsTab onOpenAccountForm={openAccountForm} />
          </TabsContent>
        </Tabs>

        <Dialog open={accountDialogOpen} onOpenChange={(open) => { setAccountDialogOpen(open); if (!open) setAccountError(null); }}>
          <DialogContent className="w-[calc(100%-1rem)] max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl p-4 sm:p-6">
            <DialogHeader>
              <DialogTitle className="font-display text-xl">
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