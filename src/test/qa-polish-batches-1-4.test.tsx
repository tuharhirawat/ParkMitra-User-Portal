import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { statusConfig } from "@/constants/bookingConstants";
import { STATUS_TABS } from "@/constants/hostDashboardConstants";
import { getStatusStyles } from "@/lib/hostDashboardHelpers";
import { PayoutStatus } from "@/constants/statuses";
import BookingCard from "@/components/booking/BookingCard";
import BookingPagination from "@/components/booking/BookingPagination";
import RescheduleConfirmationModal from "@/components/booking/RescheduleConfirmationModal";
import SlotSelector from "@/components/SpaceDetails/SlotSelector";
import BookingDatePicker from "@/components/SpaceDetails/BookingDatePicker";
import SummaryCards from "@/components/host/SummaryCards";
import SpaceCard from "@/components/host/SpaceCard";
import RouteErrorBoundary from "@/components/RouteErrorBoundary";
import SpaceSearchDashboard from "@/pages/SpaceSearchDashboard";
import HostSpaceOverviewEarningsTab from "@/components/host/tabs/HostSpaceOverviewEarningsTab";
import { VehicleType } from "@/enums/vehicleTypeEnum";
import api from "@/services/api";
import type { Booking, RescheduleConfirmation } from "@/types/booking";
import type { ParkingSlot } from "@/types/spaceDetails";
import * as locationService from "@/services/locationService";
import * as parkingHooks from "@/hooks/useParkingSpaces";

vi.mock("@/services/locationService", () => ({
  getStates: vi.fn(),
  getCitiesByState: vi.fn(),
}));

vi.mock("@/hooks/useParkingSpaces", () => ({
  useParkingSpaces: vi.fn(),
}));

vi.mock("@/services/api", () => ({
  default: { get: vi.fn() },
  getErrorMessage: (err: unknown) => (err instanceof Error ? err.message : "Error"),
}));

const baseBooking: Booking = {
  id: "bk-1",
  spaceId: "sp-1",
  spaceTitle: "Whitefield Covered Bay",
  spaceAddress: "Main Road",
  spaceCity: "Bengaluru",
  spaceTimezone: "Asia/Kolkata",
  durationMinutes: 60,
  totalPrice: 120,
  status: "Confirmed",
  computedStatus: "upcoming",
  bookingDate: "2026-12-28",
  startTime: "09:00:00",
  endTime: "10:00:00",
  createdAt: "2026-12-20T00:00:00Z",
  isCreatedByAdmin: false,
  vehicleType: "car",
  vehicleId: "v-1",
  vehicleNumber: "KA01AB1234",
  slotId: "slot-1",
  slotLabel: "C-1",
  hasUsedFreeExtension: false,
  freeExtensionMinutesUsed: 0,
};

describe("QA Polish Batches 1-4 Regression Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition: vi.fn((_ok, err) => err?.()) },
      configurable: true,
    });
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = class ResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it("QA-01: maps booking, host, and listing statuses to Oxford & Sand semantic tokens (no raw translucent Tailwind colors)", () => {
    expect(statusConfig.upcoming.color).toContain("bg-info-surface");
    expect(statusConfig.active.color).toContain("bg-success-surface");
    expect(statusConfig.completed.color).toContain("bg-neutral-surface");
    expect(statusConfig.cancelled.color).toContain("bg-danger-surface");

    expect(STATUS_TABS.find((t) => t.id === "Active")?.badgeClass).toContain("bg-success-surface");
    expect(STATUS_TABS.find((t) => t.id === "Upcoming")?.badgeClass).toContain("bg-info-surface");
    expect(STATUS_TABS.find((t) => t.id === "Cancelled")?.badgeClass).toContain("bg-danger-surface");

    expect(getStatusStyles("approved").className).toContain("bg-success-surface");
    expect(getStatusStyles("pending").className).toContain("bg-warning-surface");
    expect(getStatusStyles("rejected").className).toContain("bg-danger-surface");
    expect(PayoutStatus.onhold).toBe("onhold");

    render(
      <BookingCard
        booking={baseBooking}
        showActions
        cancelling={null}
        handleCancel={vi.fn()}
        onReschedule={vi.fn()}
      />,
    );

    const upcomingBadge = screen.getByText("Upcoming");
    expect(upcomingBadge.className).toContain("text-info");
    expect(upcomingBadge.className).not.toMatch(/blue-\d+/);

    const graceBadge = screen.getByText("Grace Available");
    expect(graceBadge.className).toContain("text-success");
    expect(graceBadge.className).not.toMatch(/green-\d+/);
  });

  it("QA-02: displays original schedule under Current Booking and proposed schedule under New Booking", () => {
    const confirmation: RescheduleConfirmation = {
      bookingId: "bk-1",
      extraMinutes: 0,
      extraCost: 0,
      newTotalPrice: 71,
      canUseFreeExtension: false,
      pricePerHour: 140,
      rescheduleDate: new Date(2026, 11, 29),
      rescheduleStartTime: "09:00",
      rescheduleEndTime: "09:30",
      isPaidExtension: false,
      freeMinutesApplied: 0,
      nextFreeExtensionMinutesUsed: 0,
      nextHasUsedFreeExtension: false,
      type: "reschedule",
      parkingExtensionCost: 0,
      serviceFee: 0,
      gst: 0,
      graceDiscount: 0,
      graceApplied: false,
      applyGraceExtension: false,
      currentBookingPrice: 71,
      baseTotalPayable: 0,
      baseParkingExtensionCost: 0,
      originalDate: "2026-12-28",
      originalStartTime: "09:00:00",
      originalEndTime: "09:30:00",
    };

    render(
      <RescheduleConfirmationModal
        confirmation={confirmation}
        onGraceToggle={vi.fn()}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        loading={false}
      />,
    );

    expect(screen.getByText("Current Booking")).toBeInTheDocument();
    expect(screen.getByText(/Dec 28, 2026/)).toBeInTheDocument();
    expect(screen.getByText("New Booking")).toBeInTheDocument();
    expect(screen.getByText(/Dec 29, 2026/)).toBeInTheDocument();
  });

  it("QA-04: exposes descriptive accessible names on BookingPagination controls", () => {
    const onPageChange = vi.fn();
    render(<BookingPagination page={2} totalPages={4} onPageChange={onPageChange} />);

    const prev = screen.getByRole("button", { name: "Previous page" });
    const next = screen.getByRole("button", { name: "Next page" });
    expect(prev).toBeEnabled();
    expect(next).toBeEnabled();

    fireEvent.click(next);
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it("QA-07: sorts slot labels naturally without mutating source order or IDs", () => {
    const rawSlots: ParkingSlot[] = [
      { id: "id-1", label: "C-1", vehicleType: VehicleType.Car },
      { id: "id-10", label: "C-10", vehicleType: VehicleType.Car },
      { id: "id-2", label: "C-2", vehicleType: VehicleType.Car },
      { id: "id-16", label: "C-16", vehicleType: VehicleType.Car },
      { id: "id-9", label: "C-9", vehicleType: VehicleType.Car },
    ];
    const setSelectedSlotId = vi.fn();

    render(
      <SlotSelector
        selectedVehicle="v-1"
        filteredVehicleSlots={rawSlots}
        availableSlots={rawSlots}
        loadingSlots={false}
        selectedSlotId=""
        setSelectedSlotId={setSelectedSlotId}
        errors={{}}
        setErrors={vi.fn()}
      />,
    );

    const buttons = screen.getAllByRole("button");
    expect(buttons.map((b) => b.textContent)).toEqual(["C-1", "C-2", "C-9", "C-10", "C-16"]);
    expect(rawSlots.map((s) => s.label)).toEqual(["C-1", "C-10", "C-2", "C-16", "C-9"]);

    fireEvent.click(buttons[1]);
    expect(setSelectedSlotId).toHaveBeenCalledWith("id-2");
  });

  it("QA-11: closes BookingDatePicker popover after selecting a date", async () => {
    const setSelectedDate = vi.fn();
    render(
      <BookingDatePicker
        selectedDate={undefined}
        setSelectedDate={setSelectedDate}
        setSelectedSlotId={vi.fn()}
        errors={{}}
        setErrors={vi.fn()}
        timezone="Asia/Kolkata"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /pick a date/i }));
    const cells = screen.getAllByRole("gridcell").filter((c) => !c.hasAttribute("disabled"));
    fireEvent.click(cells[cells.length - 1]);

    expect(setSelectedDate).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.queryByRole("grid")).toBeNull();
    });
  });

  it("QA-08 & QA-06: syncs active filters, shows city hint & reset, and restores saved scroll after results load", async () => {
    vi.mocked(locationService.getStates).mockResolvedValue([{ id: "st-1", name: "Karnataka" }]);
    vi.mocked(locationService.getCitiesByState).mockResolvedValue([{ id: "ct-1", name: "Bengaluru" }]);
    vi.mocked(parkingHooks.useParkingSpaces).mockReturnValue({
      data: { items: [], totalCount: 0, totalPages: 1, page: 1, pageSize: 10 },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof parkingHooks.useParkingSpaces>);

    sessionStorage.setItem("parkmitra:search-scroll:q=Indiranagar&page=2", "420");
    const scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/search?q=Indiranagar&page=2"]}>
          <SpaceSearchDashboard />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(scrollToSpy).toHaveBeenCalledWith({ top: 420, behavior: "auto" });
    });

    expect(screen.getByRole("button", { name: /Filters \(1\)/i })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: /Reset filters/i })[0]);
    expect(screen.getByRole("button", { name: /^Filters$/i })).toBeInTheDocument();
  });

  it("QA-09: balances SummaryCards to 4 desktop columns and renders labeled no-image fallback on host SpaceCard", () => {
    const { container } = render(
      <TooltipProvider>
        <SummaryCards listingsCount={17} totalBookings={17} totalEarnings={1731} avgRating="4.5" />
      </TooltipProvider>,
    );
    expect(container.firstElementChild?.className).toContain("grid-cols-2");
    expect(container.firstElementChild?.className).toContain("lg:grid-cols-4");
    expect(container.firstElementChild?.className).not.toContain("md:grid-cols-5");

    render(
      <SpaceCard
        space={{
          id: "s-1",
          title: "Very Long Covered Residential Courtyard Parking Bay Near Metro",
          address: "123 Outer Ring Road Service Lane",
          city: "Bengaluru",
          pricePerHour: 60,
          available: true,
          rating: 0,
          reviewCount: 0,
          listingStatus: "approved",
          imageUrls: [],
          activeCount: 0,
          upcomingCount: 2,
          totalBookings: 5,
          earnings: 450,
        }}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByText("No image available")).toBeInTheDocument();
    expect(screen.getByText("Approved").className).toContain("text-success");
    expect(screen.getByText("Available").className).toContain("text-info");
  });

  it("QA-12: shows Loading state instead of ₹0 while host earnings trend request is pending", async () => {
    let resolveReq!: (value: { data: { month: string; earnings: number }[] }) => void;
    vi.mocked(api.get).mockReturnValue(
      new Promise((res) => {
        resolveReq = res;
      }) as never,
    );

    render(<HostSpaceOverviewEarningsTab spaceId="sp-1" />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(screen.queryByText("₹0")).toBeNull();

    resolveReq({ data: [{ month: "Dec", earnings: 458 }] });
    await waitFor(() => {
      expect(screen.getByText("₹458")).toBeInTheDocument();
    });
  });

  it("RouteErrorBoundary: catches failed dynamic chunk load and renders Reload recovery panel", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const BrokenChunk = () => {
      throw new Error("Failed to fetch dynamically imported module: /assets/chunk.js");
    };

    render(
      <RouteErrorBoundary>
        <BrokenChunk />
      </RouteErrorBoundary>,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Page update available")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reload Page" })).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
