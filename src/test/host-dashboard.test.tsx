import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import HostDashboard from "@/pages/HostDashboard";
import HostDashboardSpaceOverview from "@/components/host/HostDashboardSpaceOverview";
import SummaryCards from "@/components/host/SummaryCards";
import SpaceCard from "@/components/host/SpaceCard";
import PayoutsTab from "@/components/host/payouts/PayoutsTab";
import SettlementItemsDialog from "@/components/host/payouts/SettlementItemsDialog";
import HostSpaceOverviewTab from "@/components/host/tabs/HostSpaceOverviewTab";
import HostSpaceOverviewEarningsTab from "@/components/host/tabs/HostSpaceOverviewEarningsTab";
import HostSpaceOverviewAnalyticsTab from "@/components/host/tabs/HostSpaceOverviewAnalyticsTab";
import HostSpaceOverviewBookingsTab from "@/components/host/tabs/HostSpaceOverviewBookingsTab";
import SpaceReviewersModal from "@/components/host/SpaceReviewersModal";
import { PayoutStatus } from "@/constants/statuses";
import type { Space, SpaceCardData } from "@/types/host";
import type { HostPayoutSettlement } from "@/types/hostPayout";

const apiGetMock = vi.fn();
const apiPostMock = vi.fn();
const apiPatchMock = vi.fn();
const toastSuccessMock = vi.fn();
const toastErrorMock = vi.fn();
const toastWarningMock = vi.fn();
const toastInfoMock = vi.fn();

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => toastSuccessMock(...args),
    error: (...args: unknown[]) => toastErrorMock(...args),
    warning: (...args: unknown[]) => toastWarningMock(...args),
    info: (...args: unknown[]) => toastInfoMock(...args),
  },
}));

vi.mock("@/services/api", () => ({
  default: {
    get: (...args: unknown[]) => apiGetMock(...args),
    post: (...args: unknown[]) => apiPostMock(...args),
    patch: (...args: unknown[]) => apiPatchMock(...args),
  },
  getErrorMessage: (err: unknown) =>
    err instanceof Error ? err.message : "Something went wrong. Please try again.",
}));

const useHostPayoutSummaryMock = vi.fn();
const useHostPayoutAccountMock = vi.fn();
const useHostSettlementsMock = vi.fn();
const useHostSettlementItemsMock = vi.fn();
const useSaveHostPayoutAccountMock = vi.fn();

const mockHostUser = { id: "host-1", email: "host@parkmitra.co.in" };

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: mockHostUser }),
}));

vi.mock("@/hooks/useHostPayout", () => ({
  useHostPayoutSummary: (...args: unknown[]) => useHostPayoutSummaryMock(...args),
  useHostPayoutAccount: (...args: unknown[]) => useHostPayoutAccountMock(...args),
  useHostSettlements: (...args: unknown[]) => useHostSettlementsMock(...args),
  useHostSettlementItems: (...args: unknown[]) => useHostSettlementItemsMock(...args),
  useSaveHostPayoutAccount: () => useSaveHostPayoutAccountMock(),
}));

const sampleSpaceCard: SpaceCardData = {
  id: "sp-101",
  title: "Anna Salai Covered Bay",
  address: "42 Anna Salai",
  city: "Puducherry",
  pricePerHour: 60,
  available: true,
  rating: 0,
  reviewCount: 0,
  listingStatus: "approved",
  imageUrls: [],
  activeCount: 1,
  upcomingCount: 3,
  totalBookings: 14,
  earnings: 12500,
};

const sampleSpace: Space = {
  id: "sp-101",
  title: "Anna Salai Covered Bay",
  address: "42 Anna Salai",
  city: "Puducherry",
  state: "Puducherry",
  pricePerHour: 60,
  pricePerDay: 400,
  features: ["CCTV", "Covered"],
  description: "Gated residential bay near the market.",
  available: true,
  rating: 4.5,
  reviewCount: 2,
  imageUrls: [],
  listingStatus: "approved",
  totalBookings: 14,
  earnings: 12500,
  activeNow: 1,
  upcomingCount: 3,
  pricePerHourCooldown: { isActive: false, daysRemaining: 0 },
  pricePerDayCooldown: { isActive: false, daysRemaining: 0 },
  titleCooldown: { isActive: false, daysRemaining: 0 },
  addressCooldown: { isActive: false, daysRemaining: 0 },
  featuresCooldown: { isActive: false, daysRemaining: 0 },
};

const sampleSettlement = (overrides: Partial<HostPayoutSettlement> = {}): HostPayoutSettlement => ({
  id: "st-1",
  reference: "SET-2026-001",
  status: PayoutStatus.onhold,
  linesCount: 2,
  baseTotal: 1000,
  commissionTotal: 150,
  payoutTotal: 850,
  throughDate: "2026-12-20",
  createdAt: "2026-12-21T08:00:00Z",
  paidAt: null,
  paymentMethod: null,
  paymentReference: null,
  ...overrides,
});

describe("B06: Host Dashboard components & states", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders 4 KPI tiles with exact rupee formatting and earnings tooltip trigger", () => {
    render(
      <TooltipProvider>
        <SummaryCards
          listingsCount={3}
          totalBookings={42}
          totalEarnings={18500}
          avgRating="4.6"
        />
      </TooltipProvider>,
    );

    expect(screen.getByText("My Spaces")).toBeInTheDocument();
    expect(screen.getByText("Total Bookings")).toBeInTheDocument();
    expect(screen.getByText("Potential earnings")).toBeInTheDocument();
    expect(screen.getByText("Avg Rating")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText(`₹${(18500).toLocaleString()}`)).toBeInTheDocument();
    expect(screen.getByText("4.6")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "About your earnings" })).toBeInTheDocument();
  });

  it("renders SpaceCard with 16:10 photo fallback, body status row without photo overlays, and keyboard selection", () => {
    const onSelect = vi.fn();
    render(<SpaceCard space={sampleSpaceCard} onSelect={onSelect} />);

    expect(screen.getByText("No image available")).toBeInTheDocument();
    expect(screen.getByText("No reviews yet")).toBeInTheDocument();
    expect(screen.getByText("1 In Use")).toBeInTheDocument();
    expect(screen.getByText("3 upcoming")).toBeInTheDocument();

    const card = screen.getByRole("button", { name: "Manage parking space: Anna Salai Covered Bay" });
    const mediaBox = card.querySelector(".aspect-\\[16\\/10\\]");
    expect(mediaBox).not.toBeNull();
    expect(mediaBox?.textContent).not.toContain("In Use");

    fireEvent.click(card);
    fireEvent.keyDown(card, { key: "Enter" });
    fireEvent.keyDown(card, { key: " " });
    expect(onSelect).toHaveBeenCalledTimes(3);
    expect(onSelect).toHaveBeenCalledWith("sp-101");
  });

  it("renders distinct On hold, Pending, and Paid payout badges and keeps empty state separate from API errors", () => {
    const refetchSettlements = vi.fn();
    useHostPayoutSummaryMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        hasPayoutAccount: true,
        readyAmount: 2400,
        upcomingAmount: 1200,
        inPayoutAmount: 850,
        paidTotal: 15000,
        lastPaidAt: "2026-12-10T10:00:00Z",
        settlementDelayDays: 3,
        supportEmail: "support@parkmitra.co.in",
      },
      refetch: vi.fn(),
    });
    useHostPayoutAccountMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        hasAccount: true,
        accountHolder: "Asha Rao",
        accountNumberMasked: "XXXX1234",
        ifsc: "HDFC0001234",
        upiId: "asha@upi",
        panMasked: "XXXXX1234F",
        updatedAt: "2026-11-01T10:00:00Z",
      },
      refetch: vi.fn(),
    });
    useHostSettlementItemsMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [], totalCount: 0, page: 1, pageSize: 20 },
      refetch: vi.fn(),
    });

    useHostSettlementsMock.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("Failed to load settlements"),
      data: undefined,
      refetch: refetchSettlements,
    });

    const { rerender } = render(<PayoutsTab onOpenAccountForm={vi.fn()} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Failed to load settlements");
    expect(screen.queryByText(/No payouts yet/i)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetchSettlements).toHaveBeenCalledTimes(1);

    useHostSettlementsMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [], totalCount: 0, page: 1, pageSize: 20 },
      refetch: refetchSettlements,
    });
    rerender(<PayoutsTab onOpenAccountForm={vi.fn()} />);
    expect(screen.getByText(/No payouts yet/i)).toBeInTheDocument();

    useHostSettlementsMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          sampleSettlement({ id: "1", reference: "SET-HOLD", status: PayoutStatus.onhold }),
          sampleSettlement({ id: "2", reference: "SET-PEND", status: PayoutStatus.pending }),
          sampleSettlement({ id: "3", reference: "SET-PAID", status: PayoutStatus.paid, paidAt: "2026-12-10T10:00:00Z" }),
        ],
        totalCount: 3,
        page: 1,
        pageSize: 20,
      },
      refetch: refetchSettlements,
    });
    rerender(<PayoutsTab onOpenAccountForm={vi.fn()} />);

    const onHoldBadge = screen.getByText("On hold");
    const pendingBadge = screen.getByText("Pending");
    const paidBadge = screen.getByText("Paid");
    expect(onHoldBadge.className).toContain("border-warning");
    expect(pendingBadge.className).toContain("border-warning-border");
    expect(paidBadge.className).toContain("text-success");
  });

  it("renders SettlementItemsDialog table columns, error retry with danger styling, and empty state", () => {
    const refetchItems = vi.fn();
    useHostSettlementItemsMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [
          {
            bookingReference: "PM-1001",
            bookingDate: "2026-12-18",
            spaceTitle: "Anna Salai Covered Bay",
            paymentType: "booking",
            basePrice: 500,
            hostCommission: 75,
            hostPayout: 425,
          },
        ],
        totalCount: 1,
        page: 1,
        pageSize: 20,
      },
      refetch: refetchItems,
    });

    const { rerender } = render(
      <SettlementItemsDialog
        settlement={sampleSettlement()}
        supportEmail="support@parkmitra.co.in"
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("region", { name: "Payout booking items" })).toBeInTheDocument();
    expect(screen.getByText("PM-1001")).toBeInTheDocument();
    expect(screen.getByText("₹425")).toBeInTheDocument();

    useHostSettlementItemsMock.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("Network error"),
      data: undefined,
      refetch: refetchItems,
    });
    rerender(
      <SettlementItemsDialog
        settlement={sampleSettlement()}
        supportEmail="support@parkmitra.co.in"
        onClose={vi.fn()}
      />,
    );

    const alert = screen.getByRole("alert");
    expect(alert.className).toContain("bg-danger-surface");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refetchItems).toHaveBeenCalledTimes(1);

    useHostSettlementItemsMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [], totalCount: 0, page: 1, pageSize: 20 },
      refetch: refetchItems,
    });
    rerender(
      <SettlementItemsDialog
        settlement={sampleSettlement()}
        supportEmail="support@parkmitra.co.in"
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("No bookings found for this payout.")).toBeInTheDocument();
  });

  it("renders HostSpaceOverviewTab rates, slots, features, and edit callbacks", () => {
    const onEdit = vi.fn();
    const onEditSlots = vi.fn();

    render(
      <HostSpaceOverviewTab
        space={sampleSpace}
        carSlots={[
          { id: "c1", spaceId: "sp-101", label: "C1", vehicleType: "car", isActive: true },
          { id: "c2", spaceId: "sp-101", label: "C2", vehicleType: "car", isActive: true },
        ]}
        bikeSlots={[
          { id: "b1", spaceId: "sp-101", label: "B1", vehicleType: "bike", isActive: true },
        ]}
        onEdit={onEdit}
        onEditSlots={onEditSlots}
      />,
    );

    expect(screen.getByText("CCTV")).toBeInTheDocument();
    expect(screen.getByText("₹60")).toBeInTheDocument();
    expect(screen.getByText("₹400")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Edit Details" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit Slots" }));
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEditSlots).toHaveBeenCalledTimes(1);
  });

  it("renders loading and explicit empty states for space earnings and analytics charts", async () => {
    apiGetMock.mockResolvedValue({ data: [] });

    render(
      <>
        <HostSpaceOverviewEarningsTab spaceId="sp-101" />
        <HostSpaceOverviewAnalyticsTab spaceId="sp-101" />
      </>,
    );

    expect(screen.getAllByRole("status").length).toBe(2);
    expect(await screen.findByText("No earnings data available yet.")).toBeInTheDocument();
    expect(await screen.findByText("No analytics data available yet.")).toBeInTheDocument();
  });

  it("renders HostSpaceOverviewBookingsTab linked date/sort filters and status count tabs", async () => {
    apiGetMock.mockImplementation((url: string) => {
      if (url.includes("/bookings/count")) {
        return Promise.resolve({
          data: { active: 2, upcoming: 5, completed: 9, cancelled: 1 },
        });
      }
      return Promise.resolve({
        data: { items: [], totalCount: 0, page: 1, pageSize: 10, totalPages: 1 },
      });
    });

    render(<HostSpaceOverviewBookingsTab spaceId="sp-101" />);

    expect(screen.getByLabelText("From")).toBeInTheDocument();
    expect(screen.getByLabelText("To")).toBeInTheDocument();
    expect(screen.getByLabelText("Sort by date")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Active \(2\)/i })).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByRole("button", { name: /Upcoming \(5\)/i })).toHaveAttribute("aria-pressed", "false");
    });
    expect(await screen.findByText("No active bookings.")).toBeInTheDocument();
  });

  it("renders SpaceReviewersModal customer reviews and empty state cleanly", async () => {
    apiGetMock.mockResolvedValueOnce({ data: [] });
    const { rerender } = render(<SpaceReviewersModal spaceId="sp-empty" />);
    expect(await screen.findByText("No customer reviews yet.")).toBeInTheDocument();

    apiGetMock.mockResolvedValueOnce({
      data: [
        {
          userId: "u-1",
          fullName: "Ravi Kumar",
          latestRating: 5,
          latestReview: "Easy access and shaded spot.",
          latestReviewDate: "2026-12-15T12:00:00Z",
        },
      ],
    });
    rerender(<SpaceReviewersModal spaceId="sp-filled" />);
    expect(await screen.findByText("Ravi Kumar")).toBeInTheDocument();
    expect(screen.getByText('"Easy access and shaded spot."')).toBeInTheDocument();
  });

  it("removes duplicate Payouts tab from individual space overview and keeps exact tab order", async () => {
    apiGetMock.mockImplementation((url: string) => {
      if (url.includes("/slots")) return Promise.resolve({ data: [] });
      if (url.includes("/earnings/trend")) return Promise.resolve({ data: [] });
      return Promise.resolve({ data: [] });
    });

    render(
      <TooltipProvider>
        <HostDashboardSpaceOverview
          space={sampleSpace}
          onBack={vi.fn()}
          onChanged={vi.fn()}
        />
      </TooltipProvider>,
    );

    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([
      "Overview",
      "Bookings",
      "Images",
      "Earnings",
      "Analytics",
      "Reviews",
    ]);
    expect(screen.queryByRole("tab", { name: /payouts/i })).toBeNull();
    expect(useHostPayoutSummaryMock).not.toHaveBeenCalled();
    expect(useHostPayoutAccountMock).not.toHaveBeenCalled();
    expect(useHostSettlementsMock).not.toHaveBeenCalled();

    // Earnings tab remains intact and fetches space-specific trend data.
    const earningsTab = screen.getByRole("tab", { name: "Earnings" });
    fireEvent.mouseDown(earningsTab);
    fireEvent.click(earningsTab);
    expect(await screen.findByText("No earnings data available yet.")).toBeInTheDocument();
    expect(apiGetMock).toHaveBeenCalledWith(`/Host/spaces/${sampleSpace.id}/earnings/trend`);
  });

  it("falls back gracefully to Overview when initialSection is stale 'payouts' or invalid", async () => {
    apiGetMock.mockResolvedValue({ data: [] });

    const { rerender } = render(
      <TooltipProvider>
        <HostDashboardSpaceOverview
          space={sampleSpace}
          onBack={vi.fn()}
          onChanged={vi.fn()}
          initialSection="payouts"
        />
      </TooltipProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
      expect(apiGetMock).toHaveBeenCalledWith(`/ParkingSpace/host/${sampleSpace.id}/slots`);
    });
    expect(screen.getByText(sampleSpace.description!)).toBeInTheDocument();

    rerender(
      <TooltipProvider>
        <HostDashboardSpaceOverview
          space={sampleSpace}
          onBack={vi.fn()}
          onChanged={vi.fn()}
          initialSection="unknown-section"
        />
      </TooltipProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
    });
    expect(screen.getByText(sampleSpace.description!)).toBeInTheDocument();
  });

  it("preserves account-level HostDashboard Payouts tab alongside My Spaces", async () => {
    apiGetMock.mockResolvedValue({
      data: {
        spaces: { items: [sampleSpace], totalPages: 1 },
        totalSpaces: 1,
        totalBookings: 14,
        totalEarnings: 12500,
        averageRating: 4.5,
      },
    });
    useHostPayoutSummaryMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        hasPayoutAccount: true,
        readyAmount: 2400,
        upcomingAmount: 1200,
        inPayoutAmount: 850,
        paidTotal: 15000,
        lastPaidAt: "2026-12-10T10:00:00Z",
        settlementDelayDays: 3,
        supportEmail: "support@parkmitra.co.in",
      },
      refetch: vi.fn(),
    });
    useHostPayoutAccountMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        hasAccount: true,
        accountHolder: "Asha Rao",
        accountNumberMasked: "XXXX1234",
        ifsc: "HDFC0001234",
        upiId: "asha@upi",
        panMasked: "XXXXX1234F",
        updatedAt: "2026-11-01T10:00:00Z",
      },
      refetch: vi.fn(),
    });
    useHostSettlementsMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        items: [sampleSettlement({ id: "s1", reference: "SET-ACCT-1", status: PayoutStatus.paid, paidAt: "2026-12-10T10:00:00Z" })],
        totalCount: 1,
        page: 1,
        pageSize: 20,
      },
      refetch: vi.fn(),
    });
    useHostSettlementItemsMock.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { items: [], totalCount: 0, page: 1, pageSize: 20 },
      refetch: vi.fn(),
    });
    useSaveHostPayoutAccountMock.mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    });

    render(
      <MemoryRouter>
        <TooltipProvider>
          <HostDashboard />
        </TooltipProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText("Anna Salai Covered Bay")).toBeInTheDocument();
    const payoutsTab = screen.getByRole("tab", { name: "Payouts" });
    expect(payoutsTab).toBeInTheDocument();

    fireEvent.mouseDown(payoutsTab);
    fireEvent.click(payoutsTab);

    expect(await screen.findByText("Ready for payout")).toBeInTheDocument();
    expect(screen.getByText("Payout details")).toBeInTheDocument();
    expect(screen.getByText("SET-ACCT-1")).toBeInTheDocument();
  });

  it("PM-QA-13: prevents vertical scrollbar overhang on global and individual space tab strips", async () => {
    apiGetMock.mockResolvedValue({
      data: {
        spaces: { items: [sampleSpace], totalPages: 1 },
        totalSpaces: 1,
        totalBookings: 14,
        totalEarnings: 12500,
        averageRating: 4.5,
      },
    });
    useHostPayoutSummaryMock.mockReturnValue({ isLoading: false, isError: false, data: undefined, refetch: vi.fn() });
    useHostPayoutAccountMock.mockReturnValue({ isLoading: false, isError: false, data: undefined, refetch: vi.fn() });
    useHostSettlementsMock.mockReturnValue({ isLoading: false, isError: false, data: undefined, refetch: vi.fn() });
    useHostSettlementItemsMock.mockReturnValue({ isLoading: false, isError: false, data: undefined, refetch: vi.fn() });
    useSaveHostPayoutAccountMock.mockReturnValue({ mutateAsync: vi.fn(), isPending: false });

    const { unmount } = render(
      <MemoryRouter>
        <TooltipProvider>
          <HostDashboard />
        </TooltipProvider>
      </MemoryRouter>,
    );

    const globalTabList = await screen.findByRole("tablist");
    expect(globalTabList.className).toContain("overflow-x-auto");
    expect(globalTabList.className).toContain("overflow-y-hidden");
    expect(globalTabList.innerHTML).not.toContain("bottom-[-1px]");
    expect(globalTabList.innerHTML).toContain("focus-visible:ring-inset");
    unmount();

    apiGetMock.mockResolvedValue({ data: [] });
    render(
      <TooltipProvider>
        <HostDashboardSpaceOverview space={sampleSpace} onBack={vi.fn()} onChanged={vi.fn()} />
      </TooltipProvider>,
    );
    const spaceTabList = await screen.findByRole("tablist");
    expect(spaceTabList.className).toContain("overflow-x-auto");
    expect(spaceTabList.className).toContain("overflow-y-hidden");
    expect(spaceTabList.innerHTML).not.toContain("bottom-[-1px]");
    expect(spaceTabList.innerHTML).toContain("focus-visible:ring-inset");
  });

  it("PM-QA-14: refreshes slot state and overview counts immediately after disable, enable, and add without closing modal", async () => {
    let currentSlots = [
      { id: "c1", spaceId: sampleSpace.id, label: "C-1", vehicleType: "car", isActive: true },
      { id: "c2", spaceId: sampleSpace.id, label: "C-2", vehicleType: "car", isActive: true },
      { id: "b1", spaceId: sampleSpace.id, label: "B-1", vehicleType: "bike", isActive: true },
    ];

    apiGetMock.mockImplementation((url: string) => {
      if (url.includes("/slots")) {
        return Promise.resolve({ data: currentSlots });
      }
      return Promise.resolve({ data: [] });
    });

    apiPatchMock.mockImplementation((url: string) => {
      if (url === "/Host/toggle/slot/c1") {
        currentSlots = currentSlots.map((slot) =>
          slot.id === "c1" ? { ...slot, isActive: !slot.isActive } : slot
        );
      }
      return Promise.resolve({ data: { success: true } });
    });

    apiPostMock.mockImplementation((url: string) => {
      if (url === "/Host/slot/add") {
        currentSlots = [
          ...currentSlots,
          { id: "c3", spaceId: sampleSpace.id, label: "C-3", vehicleType: "car", isActive: true },
        ];
      }
      return Promise.resolve({ data: { message: "Slot added successfully" } });
    });

    const parentOnChanged = vi.fn();
    render(
      <TooltipProvider>
        <HostDashboardSpaceOverview
          space={sampleSpace}
          onBack={vi.fn()}
          onChanged={parentOnChanged}
        />
      </TooltipProvider>,
    );

    const carCountDd = () => screen.getByText("Available Car slots").nextElementSibling;
    await waitFor(() => expect(carCountDd()).toHaveTextContent("2"));

    fireEvent.click(screen.getByRole("button", { name: "Edit Slots" }));
    expect(await screen.findByText("Manage Slots — Anna Salai Covered Bay")).toBeInTheDocument();

    // Disable C-1
    fireEvent.click(screen.getByRole("button", { name: "Disable slot C-1" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Enable slot C-1" })).toBeInTheDocument();
      expect(screen.getByText("Inactive")).toBeInTheDocument();
      expect(carCountDd()).toHaveTextContent("1");
    });
    expect(screen.getByText("Manage Slots — Anna Salai Covered Bay")).toBeInTheDocument();

    // Enable C-1
    fireEvent.click(screen.getByRole("button", { name: "Enable slot C-1" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Disable slot C-1" })).toBeInTheDocument();
      expect(screen.queryByText("Inactive")).toBeNull();
      expect(carCountDd()).toHaveTextContent("2");
    });

    // Add slot C-3
    fireEvent.click(screen.getByRole("button", { name: "Add slot" }));
    await waitFor(() => {
      expect(screen.getByText("C-3")).toBeInTheDocument();
      expect(carCountDd()).toHaveTextContent("3");
    });
    expect(toastSuccessMock).toHaveBeenCalledWith("Slot added successfully");
    expect(parentOnChanged).toHaveBeenCalledTimes(3);
  });

  it("PM-QA-14: distinguishes failed mutation from failed post-mutation refresh and locks stale controls until recovered", async () => {
    let currentSlots = [
      { id: "c1", spaceId: sampleSpace.id, label: "C-1", vehicleType: "car", isActive: true },
      { id: "c2", spaceId: sampleSpace.id, label: "C-2", vehicleType: "car", isActive: true },
    ];
    let slotGetCount = 0;

    apiGetMock.mockImplementation((url: string) => {
      if (url.includes("/slots")) {
        slotGetCount += 1;
        if (slotGetCount === 2) {
          return Promise.reject(new Error("Network timeout"));
        }
        return Promise.resolve({ data: currentSlots });
      }
      return Promise.resolve({ data: [] });
    });

    // First toggle fails at mutation layer
    apiPatchMock.mockRejectedValueOnce(new Error("Slot has an active booking"));

    render(
      <TooltipProvider>
        <HostDashboardSpaceOverview
          space={sampleSpace}
          onBack={vi.fn()}
          onChanged={vi.fn()}
        />
      </TooltipProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit Slots" }));
    await screen.findByText("C-1");

    fireEvent.click(screen.getByRole("button", { name: "Disable slot C-1" }));
    await waitFor(() => {
      expect(toastErrorMock).toHaveBeenCalledWith("Slot has an active booking");
    });
    expect(toastWarningMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Refresh Availability" })).toBeNull();
    expect(screen.getByRole("button", { name: "Disable slot C-1" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Disable slot C-2" })).toBeEnabled();

    // Second toggle succeeds on server, but authoritative refresh fails
    toastErrorMock.mockClear();
    apiPatchMock.mockImplementationOnce(() => {
      currentSlots = currentSlots.map((slot) =>
        slot.id === "c1" ? { ...slot, isActive: false } : slot
      );
      return Promise.resolve({ data: { success: true } });
    });

    fireEvent.click(screen.getByRole("button", { name: "Disable slot C-1" }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/could not be refreshed/i);
    });
    expect(toastErrorMock).not.toHaveBeenCalled();
    expect(toastWarningMock).toHaveBeenCalledWith(expect.stringMatching(/could not be refreshed/i));

    // Last confirmed state preserved, and all mutating controls locked
    expect(screen.getByText("C-1")).toBeInTheDocument();
    expect(screen.getAllByText("Active")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Disable slot C-1" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Disable slot C-2" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add slot" })).toBeDisabled();

    // Attempting clicks while stale does not issue additional writes
    fireEvent.click(screen.getByRole("button", { name: "Disable slot C-1" }));
    fireEvent.click(screen.getByRole("button", { name: "Add slot" }));
    expect(apiPatchMock).toHaveBeenCalledTimes(2);
    expect(apiPostMock).not.toHaveBeenCalled();

    // Explicit refresh retrieves authoritative data and restores controls
    fireEvent.click(screen.getByRole("button", { name: "Refresh Availability" }));
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Refresh Availability" })).toBeNull();
      expect(screen.getByRole("button", { name: "Enable slot C-1" })).toBeEnabled();
      expect(screen.getByRole("button", { name: "Disable slot C-2" })).toBeEnabled();
      expect(screen.getByRole("button", { name: "Add slot" })).toBeEnabled();
      expect(screen.getByText("Inactive")).toBeInTheDocument();
    });
    expect(toastSuccessMock).toHaveBeenCalledWith("Slot availability refreshed");
  });

  it("PM-QA-14: shows add-refresh warning instead of misleading error or success toast when add succeeds but refresh fails", async () => {
    let slotGetCount = 0;
    const baseSlots = [
      { id: "c1", spaceId: sampleSpace.id, label: "C-1", vehicleType: "car", isActive: true },
    ];

    apiGetMock.mockImplementation((url: string) => {
      if (url.includes("/slots")) {
        slotGetCount += 1;
        if (slotGetCount === 2) return Promise.reject(new Error("Refresh failed"));
        return Promise.resolve({
          data: slotGetCount >= 3
            ? [...baseSlots, { id: "c2", spaceId: sampleSpace.id, label: "C-2", vehicleType: "car", isActive: true }]
            : baseSlots,
        });
      }
      return Promise.resolve({ data: [] });
    });
    apiPostMock.mockResolvedValueOnce({ data: { message: "Slot added" } });

    render(
      <TooltipProvider>
        <HostDashboardSpaceOverview space={sampleSpace} onBack={vi.fn()} onChanged={vi.fn()} />
      </TooltipProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit Slots" }));
    await screen.findByText("C-1");

    fireEvent.click(screen.getByRole("button", { name: "Add slot" }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(/slot was added, but latest availability could not be refreshed/i);
    });
    expect(toastErrorMock).not.toHaveBeenCalled();
    expect(toastSuccessMock).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Add slot" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Disable slot C-1" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Refresh Availability" }));
    await waitFor(() => {
      expect(screen.getByText("C-2")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Add slot" })).toBeEnabled();
    });
  });

  it("PM-QA-14: serializes slot mutations to prevent rapid duplicate toggles, cross-slot races, and concurrent adds", async () => {
    let resolvePatch!: () => void;
    const patchPromise = new Promise<{ data: { success: boolean } }>((resolve) => {
      resolvePatch = () => resolve({ data: { success: true } });
    });

    apiGetMock.mockResolvedValue({
      data: [
        { id: "c1", spaceId: sampleSpace.id, label: "C-1", vehicleType: "car", isActive: true },
        { id: "c2", spaceId: sampleSpace.id, label: "C-2", vehicleType: "car", isActive: true },
      ],
    });
    apiPatchMock.mockReturnValueOnce(patchPromise);

    render(
      <TooltipProvider>
        <HostDashboardSpaceOverview space={sampleSpace} onBack={vi.fn()} onChanged={vi.fn()} />
      </TooltipProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Edit Slots" }));
    await screen.findByText("C-1");

    const disableC1 = screen.getByRole("button", { name: "Disable slot C-1" });
    const disableC2 = screen.getByRole("button", { name: "Disable slot C-2" });
    const addSlot = screen.getByRole("button", { name: "Add slot" });

    // Rapid duplicate click + cross-slot click + add click before first promise resolves
    fireEvent.click(disableC1);
    fireEvent.click(disableC1);
    fireEvent.click(disableC2);
    fireEvent.click(addSlot);

    expect(apiPatchMock).toHaveBeenCalledTimes(1);
    expect(apiPatchMock).toHaveBeenCalledWith("/Host/toggle/slot/c1");
    expect(apiPostMock).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(disableC1).toBeDisabled();
      expect(disableC2).toBeDisabled();
      expect(addSlot).toBeDisabled();
    });

    resolvePatch();
    await waitFor(() => {
      expect(disableC1).toBeEnabled();
      expect(disableC2).toBeEnabled();
      expect(addSlot).toBeEnabled();
    });
  });

  it("PM-QA-16: restores focus to Edit Slots and Edit Details buttons on Escape and close button, and renders visible Edit Space subtitle", async () => {
    apiGetMock.mockResolvedValue({
      data: [
        { id: "c1", spaceId: sampleSpace.id, label: "C-1", vehicleType: "car", isActive: true },
      ],
    });

    render(
      <TooltipProvider>
        <HostDashboardSpaceOverview space={sampleSpace} onBack={vi.fn()} onChanged={vi.fn()} />
      </TooltipProvider>,
    );

    const editSlotsBtn = screen.getByRole("button", { name: "Edit Slots" });
    const editDetailsBtn = screen.getByRole("button", { name: "Edit Details" });

    // Slot dialog: Escape
    editSlotsBtn.focus();
    fireEvent.click(editSlotsBtn);
    expect(await screen.findByRole("dialog", { name: /manage slots/i })).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement || document.body, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(editSlotsBtn);
    });

    // Slot dialog: Close button
    fireEvent.click(editSlotsBtn);
    expect(await screen.findByRole("dialog", { name: /manage slots/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(editSlotsBtn);
    });

    // Edit Space dialog: accessible name, visible subtitle, Escape & Close button focus restoration
    editDetailsBtn.focus();
    fireEvent.click(editDetailsBtn);
    const editDialog = await screen.findByRole("dialog", { name: "Edit Space" });
    expect(editDialog).toHaveAccessibleDescription("Update your listing details, rates, and amenities.");
    expect(screen.getByText("Update your listing details, rates, and amenities.")).toBeVisible();
    fireEvent.keyDown(document.activeElement || document.body, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(editDetailsBtn);
    });

    fireEvent.click(editDetailsBtn);
    expect(await screen.findByRole("dialog", { name: "Edit Space" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(editDetailsBtn);
    });
  });
});
