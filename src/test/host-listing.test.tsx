import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import HostSpaceListingsSummaryDashboard from "@/components/host-listing/HostSpaceListingsSummaryDashboard";
import SpaceListingSummaryCards from "@/components/host-listing/SpaceListingSummaryCards";
import HostListingPage from "@/components/host-listing/HostListingPage";
import SlotManagementDialog from "@/components/host/SlotManagementDialog";
import EditSpaceDialog from "@/components/host/EditSpaceDialog";
import LocationPickerDialog from "@/components/LocationPickerDialog";
import type { Space } from "@/types/host";

const mockHostUser = {
  userId: "host-1",
  name: "Test Host",
  email: "host@example.com",
  isHost: true,
};

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: mockHostUser,
    loading: false,
    refreshUser: vi.fn(),
  }),
}));

const mockApiGet = vi.fn();
const mockApiPost = vi.fn();
const mockApiPatch = vi.fn();
const mockApiDelete = vi.fn();
const mockApiPut = vi.fn();

vi.mock("@/services/api", () => ({
  default: {
    get: (...args: unknown[]) => mockApiGet(...args),
    post: (...args: unknown[]) => mockApiPost(...args),
    patch: (...args: unknown[]) => mockApiPatch(...args),
    delete: (...args: unknown[]) => mockApiDelete(...args),
    put: (...args: unknown[]) => mockApiPut(...args),
  },
  getErrorMessage: () => "Request failed",
}));

vi.mock("@/services/locationService", () => ({
  getStates: vi.fn().mockResolvedValue([{ id: "s1", name: "Andhra Pradesh" }]),
  getCitiesByState: vi.fn().mockResolvedValue([{ id: "c1", name: "Visakhapatnam" }]),
}));

vi.mock("@/components/MapWithSearch", async () => {
  const React = await import("react");
  return {
    default: React.forwardRef((_props, _ref) => <div data-testid="mock-map">Map</div>),
  };
});

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    loading: vi.fn(),
  },
}));

describe("Batch 7 — Host Listing & Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders balanced status tiles with counts, semantic colors, and Apply New Space action card", async () => {
    mockApiGet.mockResolvedValueOnce({
      data: { items: [], totalCount: 0, page: 1, pageSize: 10 },
    });

    render(
      <MemoryRouter>
        <HostSpaceListingsSummaryDashboard
          initialSummary={{ total: 6, pending: 2, approved: 3, rejected: 1 }}
          onSummaryChange={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { name: /your space listings/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /pending/i })).toHaveTextContent("2");
    expect(screen.getByRole("button", { name: /approved/i })).toHaveTextContent("3");
    expect(screen.getByRole("button", { name: /rejected/i })).toHaveTextContent("1");
    expect(screen.getByRole("button", { name: /apply new space/i })).toBeInTheDocument();

    // Ensure breadcrumb uses semantic nav landmark
    expect(screen.getByRole("navigation", { name: /breadcrumb/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /pending/i }));
    await waitFor(() => {
      expect(mockApiGet).toHaveBeenCalledWith(
        "/ParkingSpace/MySpaceListings?status=pending&page=1"
      );
    });
    expect(screen.getByText("Pending")).toHaveAttribute("aria-current", "page");
  });

  it("shows rejection reason with Reapply action and pending Cancel Listing action", () => {
    const onReapply = vi.fn();
    const onCancel = vi.fn();

    const { rerender } = render(
      <SpaceListingSummaryCards
        space={{
          id: "sp-1",
          title: "MG Road Covered Bay",
          address: "42 MG Road",
          city: "Visakhapatnam",
          imageUrl: "",
          rejectionReason: "Entrance photo is blurry",
        }}
        status="rejected"
        onReapply={onReapply}
      />
    );

    expect(screen.getByText(/Entrance photo is blurry/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /reapply/i }));
    expect(onReapply).toHaveBeenCalledTimes(1);

    rerender(
      <SpaceListingSummaryCards
        space={{
          id: "sp-2",
          title: "Beach Road Driveway",
          address: "10 Beach Road",
          city: "Visakhapatnam",
          imageUrl: "",
        }}
        status="pending"
        onCancel={onCancel}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: /cancel listing/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("shows validation messages when submitting blank HostListingPage form", async () => {
    render(
      <MemoryRouter>
        <HostListingPage />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { name: /list your parking space/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /publish listing/i }));

    await waitFor(() => {
      expect(screen.getByText(/Title must be at least 5 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/Address must be at least 5 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/Price per hour is required/i)).toBeInTheDocument();
      expect(screen.getByText(/Please select at least one feature/i)).toBeInTheDocument();
    });
  });

  it("groups slots into Car and Bike sections with Active/Inactive badges and accessible Add button", () => {
    render(
      <SlotManagementDialog
        open
        spaceId="sp-1"
        spaceTitle="Harbor Garage"
        slots={[
          { id: "1", label: "C-1", vehicleType: "car", isActive: true },
          { id: "2", label: "C-2", vehicleType: "car", isActive: false },
          { id: "3", label: "B-1", vehicleType: "bike", isActive: true },
        ]}
        onClose={vi.fn()}
        onChanged={vi.fn()}
      />
    );

    expect(screen.getByRole("region", { name: /car slots/i })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: /bike slots/i })).toBeInTheDocument();
    expect(screen.getByText("C-1")).toBeInTheDocument();
    expect(screen.getByText("C-2")).toBeInTheDocument();
    expect(screen.getByText("B-1")).toBeInTheDocument();
    expect(screen.getAllByText("Active")).toHaveLength(2);
    expect(screen.getByText("Inactive")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add slot/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /disable slot c-1/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /enable slot c-2/i })).toBeInTheDocument();
  });

  it("renders EditSpaceDialog in read-only View Space mode for pending listings and shows cooldown notice", () => {
    const pendingSpace = {
      id: "sp-1",
      title: "Pending Plaza",
      address: "1 Main St",
      city: "Visakhapatnam",
      state: "Andhra Pradesh",
      lat: 17.68,
      lng: 83.21,
      pricePerHour: 40,
      pricePerDay: 250,
      description: "Covered parking",
      features: ["CCTV"],
      listingStatus: "pending",
      titleCooldown: { isActive: true, daysRemaining: 5 },
    } as unknown as Space;

    render(<EditSpaceDialog space={pendingSpace} onClose={vi.fn()} onSaved={vi.fn()} />);

    expect(screen.getByText("View Space")).toBeInTheDocument();
    expect(screen.getByText("Can be changed in 5 days")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /save changes/i })).not.toBeInTheDocument();
  });

  it("renders LocationPickerDialog with visible foreground title and disables Confirm until location is picked", () => {
    render(
      <LocationPickerDialog
        open
        pendingLocation={null}
        isFetchingLocation={false}
        onOpenChange={vi.fn()}
        onLoadingChange={vi.fn()}
        onSelect={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    const title = screen.getByText("Select Location");
    expect(title.className).toContain("text-foreground");
    expect(title.className).not.toContain("text-white");
    expect(screen.getByRole("button", { name: /confirm location/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /use current location/i })).toBeEnabled();
  });
});
