import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import HostListingPage from "@/components/host-listing/HostListingPage";
import HostOnboardingModal from "@/components/host-listing/HostOnboardingModal";
import HostSpaceListingsSummaryDashboard from "@/components/host-listing/HostSpaceListingsSummaryDashboard";
import { HostSpacesListingsCount } from "@/types/hostSpaceListings";
import { Button } from "@/components/ui/button";
import api from "@/services/api";

const HostSpaceListingsDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const [hostModalOpen, setHostModalOpen] = useState(false);
  const [summary, setSummary] = useState<HostSpacesListingsCount | null>(null);
  const [checkingListings, setCheckingListings] = useState(true);
  const [listingsError, setListingsError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setCheckingListings(false);
      return;
    }

    if (!user.isHost) {
      setHostModalOpen(true);
      setCheckingListings(false);
      return;
    }

    let cancelled = false;

    const loadListingsSummary = async () => {
      setCheckingListings(true);
      setListingsError(null);

      try {
        const response = await api.get<HostSpacesListingsCount>(
          "/ParkingSpace/MySpaceListingsCount"
        );

        if (cancelled) return;

        setSummary(response.data);
      } catch (error) {
        if (cancelled) return;

        console.error(
          "Failed to load host space listings summary.",
          {
            error,
            userId: user.userId,
            endpoint: "/ParkingSpace/MySpaceListingsCount",
          }
        );

        setSummary(null);
        setListingsError("Unable to load your parking space listings. Please try again.");
      } finally {
        if (!cancelled) {
          setCheckingListings(false);
        }
      }
    };

    loadListingsSummary();

    return () => {
      cancelled = true;
    };
  }, [user]);

  if (authLoading || checkingListings) {
    return (
      <div
        className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-10 min-h-[70vh] space-y-6"
        aria-busy="true"
        aria-label="Loading your space listings"
      >
        <div className="h-4 w-24 rounded-sm skeleton-shimmer" />
        <div className="space-y-2">
          <div className="h-8 w-64 rounded-sm skeleton-shimmer" />
          <div className="h-4 w-96 max-w-full rounded-sm skeleton-shimmer" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-[148px] rounded-card border border-border skeleton-shimmer" />
          ))}
        </div>
      </div>
    );
  }

  if (!user?.isHost) {
    return (
      <HostOnboardingModal
        open={hostModalOpen}
        onOpenChange={setHostModalOpen}
      />
    );
  }

  if (listingsError) {
    return (
      <div className="mx-auto max-w-[600px] px-4 py-16">
        <div
          role="alert"
          className="rounded-card border border-danger-border bg-danger-surface p-6 sm:p-8 text-center"
        >
          <h2 className="font-display text-lg font-semibold text-foreground">
            Unable to load your listings
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            {listingsError}
          </p>

          <Button
            type="button"
            variant="outline"
            onClick={() => window.location.reload()}
            className="mt-5 min-h-[44px] sm:min-h-[40px] bg-card"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  if (!summary || summary.total === 0) {
    return <HostListingPage />;
  }

  return (
    <HostSpaceListingsSummaryDashboard
      initialSummary={summary}
      onSummaryChange={setSummary}
    />
  );
};

export default HostSpaceListingsDashboard;