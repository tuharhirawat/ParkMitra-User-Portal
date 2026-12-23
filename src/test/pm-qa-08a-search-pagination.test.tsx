import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import SpaceSearchDashboard from "@/pages/SpaceSearchDashboard";
import { VehicleType } from "@/enums/vehicleTypeEnum";
import type { ParkingSpaceSearchDashboardSummary } from "@/types/spaceDetails";
import * as locationService from "@/services/locationService";
import * as parkingHooks from "@/hooks/useParkingSpaces";

vi.mock("@/services/locationService", () => ({
  getStates: vi.fn(),
  getCitiesByState: vi.fn(),
}));

vi.mock("@/hooks/useParkingSpaces", () => ({
  useParkingSpaces: vi.fn(),
}));

const makeSpace = (id: string, title: string): ParkingSpaceSearchDashboardSummary => ({
  id,
  title,
  address: "Test Street",
  city: "Puducherry",
  lat: 11.94,
  lng: 79.81,
  pricePerHour: 60,
  rating: 4.2,
  reviewCount: 3,
  vehicleTypes: [VehicleType.Car],
  hasCctv: false,
  imageUrl: null,
});

const page1Items = Array.from({ length: 10 }, (_, i) =>
  makeSpace(`p1-${i + 1}`, `Page One Lot ${i + 1}`),
);
const page2Items = Array.from({ length: 5 }, (_, i) =>
  makeSpace(`p2-${i + 1}`, `Page Two Lot ${i + 1}`),
);

const TestHarness = ({ initialEntries }: { initialEntries: string[] }) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  const Shell = () => {
    const location = useLocation();
    const navigate = useNavigate();
    return (
      <>
        <nav aria-label="Test navbar">
          <Link to="/search">Find Parking</Link>
          <button type="button" onClick={() => navigate(-1)}>
            Browser Back
          </button>
          <button type="button" onClick={() => navigate(1)}>
            Browser Forward
          </button>
          <span data-testid="current-url">{`${location.pathname}${location.search}`}</span>
        </nav>
        <Routes>
          <Route path="/search" element={<SpaceSearchDashboard />} />
          <Route path="/space/:id" element={<h1>Space Detail View</h1>} />
        </Routes>
      </>
    );
  };

  return (
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={initialEntries}>
        <Shell />
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe("PM-QA-08A: Search URL & same-route pagination synchronization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(locationService.getStates).mockResolvedValue([
      { id: "st-1", name: "Puducherry" },
    ]);
    vi.mocked(locationService.getCitiesByState).mockResolvedValue([
      { id: "ct-1", name: "Puducherry" },
    ]);
    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition: vi.fn((_ok, err) => err?.()) },
      configurable: true,
    });
    vi.mocked(parkingHooks.useParkingSpaces).mockImplementation(({ page }) => {
      const items = page === 2 ? page2Items : page1Items;
      return {
        data: { items, totalCount: 15, page, pageSize: 10, totalPages: 2 },
        isLoading: false,
        isError: false,
      } as unknown as ReturnType<typeof parkingHooks.useParkingSpaces>;
    });
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  it("resets page 2 results immediately to page 1 when clicking navbar Find Parking (/search) without reload", async () => {
    render(<TestHarness initialEntries={["/search?page=2"]} />);

    expect(screen.getByTestId("current-url")).toHaveTextContent("/search?page=2");
    expect(screen.getByText("Page Two Lot 1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();

    fireEvent.click(screen.getByRole("link", { name: "Find Parking" }));

    await waitFor(() => {
      expect(screen.getByTestId("current-url")).toHaveTextContent(/^\/search$/);
    });
    expect(screen.getByText("Page One Lot 1")).toBeInTheDocument();
    expect(screen.queryByText("Page Two Lot 1")).toBeNull();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
    expect(parkingHooks.useParkingSpaces).toHaveBeenLastCalledWith({
      page: 1,
      search: "",
      cityId: undefined,
      vehicleType: null,
    });
  });

  it("clears active query, state, city, vehicle, and page when navbar Find Parking navigates to /search", async () => {
    render(
      <TestHarness
        initialEntries={["/search?q=Beach&state=st-1&city=ct-1&vehicle=car&page=2"]}
      />,
    );

    expect(screen.getByDisplayValue("Beach")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Filters \(4\)/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: "Find Parking" }));

    await waitFor(() => {
      expect(screen.getByTestId("current-url")).toHaveTextContent(/^\/search$/);
    });
    expect(screen.getByPlaceholderText("Search by city, area, or name...")).toHaveValue("");
    expect(parkingHooks.useParkingSpaces).toHaveBeenLastCalledWith({
      page: 1,
      search: "",
      cityId: undefined,
      vehicleType: null,
    });
  });

  it("preserves page=2 and restores saved scroll offset when returning from listing detail via browser Back", async () => {
    const scrollToSpy = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    Object.defineProperty(window, "scrollY", { value: 939, configurable: true });

    render(<TestHarness initialEntries={["/search?page=2"]} />);

    fireEvent.click(screen.getByRole("link", { name: "View parking details: Page Two Lot 1" }));
    expect(screen.getByRole("heading", { name: "Space Detail View" })).toBeInTheDocument();
    expect(sessionStorage.getItem("parkmitra:search-scroll:page=2")).toBe("939");

    fireEvent.click(screen.getByRole("button", { name: "Browser Back" }));

    await waitFor(() => {
      expect(screen.getByTestId("current-url")).toHaveTextContent("/search?page=2");
      expect(scrollToSpy).toHaveBeenCalledWith({ top: 939, behavior: "auto" });
    });
    expect(screen.getByText("Page Two Lot 1")).toBeInTheDocument();
  });

  it("keeps browser Back/Forward synchronized across pagination transitions", async () => {
    render(<TestHarness initialEntries={["/search"]} />);

    expect(screen.getByText("Page One Lot 1")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    await waitFor(() => {
      expect(screen.getByTestId("current-url")).toHaveTextContent("/search?page=2");
    });
    expect(screen.getByText("Page Two Lot 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Browser Back" }));
    await waitFor(() => {
      expect(screen.getByTestId("current-url")).toHaveTextContent(/^\/search$/);
    });
    expect(screen.getByText("Page One Lot 1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Browser Forward" }));
    await waitFor(() => {
      expect(screen.getByTestId("current-url")).toHaveTextContent("/search?page=2");
    });
    expect(screen.getByText("Page Two Lot 1")).toBeInTheDocument();
  });

  it("treats absent and malformed page query params consistently as page 1", () => {
    const malformed = [
      "/search",
      "/search?page=abc",
      "/search?page=0",
      "/search?page=-2",
      "/search?page=2.5",
      "/search?page=2abc",
      "/search?page=1e2",
      "/search?page=+2",
      "/search?page=Infinity",
      "/search?page=",
    ];

    for (const entry of malformed) {
      const { unmount } = render(<TestHarness initialEntries={[entry]} />);
      expect(parkingHooks.useParkingSpaces).toHaveBeenLastCalledWith({
        page: 1,
        search: "",
        cityId: undefined,
        vehicleType: null,
      });
      expect(screen.getByText("Page One Lot 1")).toBeInTheDocument();
      unmount();
    }
  });

  it("cancels a pending debounced search when clicking navbar Find Parking before the debounce fires", async () => {
    vi.useFakeTimers();
    try {
      render(<TestHarness initialEntries={["/search?page=2"]} />);

      const input = screen.getByPlaceholderText("Search by city, area, or name...");
      fireEvent.change(input, { target: { value: "White Town" } });
      expect(input).toHaveValue("White Town");

      // Navigate via navbar before the 400ms debounce timer completes
      vi.advanceTimersByTime(200);
      fireEvent.click(screen.getByRole("link", { name: "Find Parking" }));

      expect(screen.getByTestId("current-url")).toHaveTextContent(/^\/search$/);
      expect(input).toHaveValue("");

      // Even after the original debounce window elapses, the stale query must not fire
      vi.advanceTimersByTime(500);

      expect(screen.getByTestId("current-url")).toHaveTextContent(/^\/search$/);
      expect(input).toHaveValue("");
      expect(screen.getByText("Page One Lot 1")).toBeInTheDocument();
      expect(parkingHooks.useParkingSpaces).toHaveBeenLastCalledWith({
        page: 1,
        search: "",
        cityId: undefined,
        vehicleType: null,
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("PM-QA-08B: reconciles out-of-range page (e.g. page=3 of 2) to last valid page via replace and preserves filters", async () => {
    vi.mocked(parkingHooks.useParkingSpaces).mockImplementation(({ page, search, cityId, vehicleType }) => {
      const items = page === 2 ? page2Items : page === 1 ? page1Items : [];
      return {
        data: { items, totalCount: 15, page, pageSize: 10, totalPages: 2 },
        isLoading: false,
        isError: false,
        // echo unused params for realism
        _meta: { search, cityId, vehicleType },
      } as unknown as ReturnType<typeof parkingHooks.useParkingSpaces>;
    });

    render(
      <TestHarness initialEntries={["/search?q=Beach&state=st-1&city=ct-1&vehicle=car&page=3"]} />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("current-url")).toHaveTextContent(
        "/search?q=Beach&state=st-1&city=ct-1&vehicle=car&page=2",
      );
    });
    expect(screen.getByText("Page Two Lot 1")).toBeInTheDocument();
    expect(screen.queryByText("No parking spaces available.")).toBeNull();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("PM-QA-08B: reconciles huge safe integer page=9999999 down to page 1 when only 1 page exists", async () => {
    vi.mocked(parkingHooks.useParkingSpaces).mockImplementation(({ page }) => ({
      data: {
        items: page === 1 ? page1Items.slice(0, 4) : [],
        totalCount: 4,
        page,
        pageSize: 10,
        totalPages: 1,
      },
      isLoading: false,
      isError: false,
    }) as unknown as ReturnType<typeof parkingHooks.useParkingSpaces>);

    render(<TestHarness initialEntries={["/search?page=9999999"]} />);

    await waitFor(() => {
      expect(screen.getByTestId("current-url")).toHaveTextContent(/^\/search$/);
    });
    expect(screen.getByText("Page One Lot 1")).toBeInTheDocument();
    expect(screen.queryByText("No parking spaces available.")).toBeNull();
  });

  it("PM-QA-08B: preserves genuine zero-result dataset without redirect loop", async () => {
    vi.mocked(parkingHooks.useParkingSpaces).mockReturnValue({
      data: { items: [], totalCount: 0, page: 1, pageSize: 10, totalPages: 0 },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof parkingHooks.useParkingSpaces>);

    render(<TestHarness initialEntries={["/search?q=NoMatchCity"]} />);

    expect(screen.getByText("0 Parking Spaces Found")).toBeInTheDocument();
    expect(screen.getByText("No parking spaces available.")).toBeInTheDocument();
    expect(screen.getByTestId("current-url")).toHaveTextContent("/search?q=NoMatchCity");
  });
});
