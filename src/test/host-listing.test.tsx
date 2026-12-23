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

const mockToastError = vi.fn();
const mockToastSuccess = vi.fn();

vi.mock("@/components/MapWithSearch", async () => {
  const React = await import("react");
  return {
    default: React.forwardRef(
      (props: { onSelect?: (loc: { lat: number; lng: number; address: string }) => void }, _ref) => (
        <div data-testid="mock-map">
          <button
            type="button"
            onClick={() =>
              props.onSelect?.({
                lat: 17.7125,
                lng: 83.3198,
                address: "RK Beach Road, Visakhapatnam, Andhra Pradesh",
              })
            }
          >
            Pick sample landmark
          </button>
        </div>
      )
    ),
  };
});

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

if (typeof URL.createObjectURL === "undefined") {
  URL.createObjectURL = vi.fn(() => "blob:mock-preview");
}
if (typeof URL.revokeObjectURL === "undefined") {
  URL.revokeObjectURL = vi.fn();
}

vi.mock("sonner", () => ({
  toast: {
    success: (...args: unknown[]) => mockToastSuccess(...args),
    error: (...args: unknown[]) => mockToastError(...args),
    warning: vi.fn(),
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

    const dialog = screen.getByRole("dialog", { name: "View Space" });
    expect(dialog).toHaveAccessibleDescription("Review submitted details for this pending listing.");
    expect(screen.getByText("View Space")).toBeInTheDocument();
    expect(screen.getByText("Review submitted details for this pending listing.")).toBeVisible();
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

  it("PM-QA-15: clears only address validation error after map confirmation and preserves it on cancel", async () => {
    render(
      <MemoryRouter>
        <HostListingPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /publish listing/i }));
    await waitFor(() => {
      expect(screen.getByText(/Title must be at least 5 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/Address must be at least 5 characters/i)).toBeInTheDocument();
      expect(screen.getByText(/Price per hour is required/i)).toBeInTheDocument();
      expect(screen.getByText(/Please select at least one feature/i)).toBeInTheDocument();
    });

    // Open map, pick a landmark, then cancel without confirming
    fireEvent.click(screen.getByPlaceholderText(/Click to select location/i));
    fireEvent.click(await screen.findByRole("button", { name: "Pick sample landmark" }));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(screen.getByText(/Address must be at least 5 characters/i)).toBeInTheDocument();

    // Open map again, pick landmark, and confirm
    fireEvent.click(screen.getByPlaceholderText(/Click to select location/i));
    fireEvent.click(await screen.findByRole("button", { name: "Pick sample landmark" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Location" }));

    await waitFor(() => {
      expect(screen.queryByText(/Address must be at least 5 characters/i)).toBeNull();
    });
    expect(screen.getByPlaceholderText(/Click to select location/i)).toHaveValue(
      "RK Beach Road, Visakhapatnam, Andhra Pradesh"
    );
    expect(screen.getByText(/Title must be at least 5 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/Price per hour is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Please select at least one feature/i)).toBeInTheDocument();
    expect(mockToastSuccess).toHaveBeenCalledWith("Location selected");
  });

  it("PM-QA-17: enforces 5-image total cap across existing and newly uploaded photos on reapply", async () => {
    const makeFile = (name: string) => new File(["img"], name, { type: "image/jpeg" });

    const reapplyFour = {
      id: "sp-reapply-4",
      title: "Beach Road Bay",
      address: "10 Beach Road, Visakhapatnam",
      stateName: "Andhra Pradesh",
      cityName: "Visakhapatnam",
      lat: 17.71,
      lng: 83.32,
      pricePerHour: 50,
      pricePerDay: 300,
      description: "Shaded parking",
      carSlots: 2,
      bikeSlots: 1,
      features: ["CCTV"],
      imageUrls: [
        "https://cdn.example.com/1.jpg",
        "https://cdn.example.com/2.jpg",
        "https://cdn.example.com/3.jpg",
        "https://cdn.example.com/4.jpg",
      ],
    };

    const { unmount } = render(
      <MemoryRouter>
        <HostListingPage editSpace={reapplyFour} />
      </MemoryRouter>
    );

    const fileInput = screen.getByLabelText("Upload parking space photos");
    expect(screen.getByRole("button", { name: /add photo/i })).toBeInTheDocument();

    // 4 existing + 2 new -> rejected
    fireEvent.change(fileInput, { target: { files: [makeFile("a.jpg"), makeFile("b.jpg")] } });
    expect(mockToastError).toHaveBeenCalledWith("Maximum 5 images allowed");
    expect(screen.getAllByRole("img")).toHaveLength(4);

    // 4 existing + 1 new -> accepted, Add photo tile hidden
    mockToastError.mockClear();
    fireEvent.change(fileInput, { target: { files: [makeFile("a.jpg")] } });
    expect(mockToastError).not.toHaveBeenCalled();
    expect(screen.getAllByRole("img")).toHaveLength(5);
    expect(screen.queryByRole("button", { name: /add photo/i })).toBeNull();

    // Remove 1 existing image -> Add photo tile returns and adding 1 new succeeds
    fireEvent.click(screen.getByRole("button", { name: "Remove photo 1" }));
    expect(screen.getAllByRole("img")).toHaveLength(4);
    expect(screen.getByRole("button", { name: /add photo/i })).toBeInTheDocument();
    fireEvent.change(fileInput, { target: { files: [makeFile("b.jpg")] } });
    expect(screen.getAllByRole("img")).toHaveLength(5);
    unmount();

    // 5 existing -> Add photo hidden and extra upload rejected
    const reapplyFive = {
      ...reapplyFour,
      id: "sp-reapply-5",
      imageUrls: [...reapplyFour.imageUrls, "https://cdn.example.com/5.jpg"],
    };
    const { unmount: unmountFive } = render(
      <MemoryRouter>
        <HostListingPage editSpace={reapplyFive} />
      </MemoryRouter>
    );
    expect(screen.getAllByRole("img")).toHaveLength(5);
    expect(screen.queryByRole("button", { name: /add photo/i })).toBeNull();
    fireEvent.change(screen.getByLabelText("Upload parking space photos"), {
      target: { files: [makeFile("extra.jpg")] },
    });
    expect(mockToastError).toHaveBeenCalledWith("Maximum 5 images allowed");
    expect(screen.getAllByRole("img")).toHaveLength(5);
    unmountFive();

    // New listing still accepts 5 images and rejects 6th
    mockToastError.mockClear();
    render(
      <MemoryRouter>
        <HostListingPage />
      </MemoryRouter>
    );
    const newInput = screen.getByLabelText("Upload parking space photos");
    fireEvent.change(newInput, {
      target: {
        files: [makeFile("1.jpg"), makeFile("2.jpg"), makeFile("3.jpg"), makeFile("4.jpg"), makeFile("5.jpg")],
      },
    });
    expect(mockToastError).not.toHaveBeenCalled();
    expect(screen.getAllByRole("img")).toHaveLength(5);
    expect(screen.queryByRole("button", { name: /add photo/i })).toBeNull();
    fireEvent.change(newInput, { target: { files: [makeFile("6.jpg")] } });
    expect(mockToastError).toHaveBeenCalledWith("Maximum 5 images allowed");
  });
});
