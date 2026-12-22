import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import SpaceSearchDashboard from "@/pages/SpaceSearchDashboard";
import ParkingCard from "@/components/ParkingCard";
import { VehicleType } from "@/enums/vehicleTypeEnum";
import type { ParkingSpaceSearchDashboardSummary } from "@/types/spaceDetails";
import api from "@/services/api";
import { getStates, getCitiesByState } from "@/services/locationService";

vi.mock("@/services/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/api")>();
  return {
    ...actual,
    default: {
      get: vi.fn(),
    },
  };
});

vi.mock("@/services/locationService", () => ({
  getStates: vi.fn(),
  getCitiesByState: vi.fn(),
}));

const mockedGet = vi.mocked(api.get);
const mockedGetStates = vi.mocked(getStates);
const mockedGetCitiesByState = vi.mocked(getCitiesByState);

if (!Object.getOwnPropertyDescriptor(navigator, "geolocation")) {
  Object.defineProperty(navigator, "geolocation", {
    configurable: true,
    value: {
      getCurrentPosition: (_success: unknown, error?: () => void) => {
        if (error) error();
      },
    },
  });
}

function makeSpace(
  overrides: Partial<ParkingSpaceSearchDashboardSummary> = {},
): ParkingSpaceSearchDashboardSummary {
  return {
    id: "space-1",
    title: "MG Road Covered Courtyard",
    address: "12 MG Road, Near Metro Gate 2, Bengaluru",
    city: "Bengaluru",
    pricePerHour: 45,
    vehicleTypes: [VehicleType.Car, VehicleType.Bike],
    rating: 4.5,
    reviewCount: 12,
    imageUrl: "https://cdn.example.com/lot.jpg",
    lat: 12.9756,
    lng: 77.6068,
    hasCctv: true,
    ...overrides,
  };
}

function renderDashboard(initialEntry = "/search") {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={qc}>
      <MotionConfig reducedMotion="user">
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/search" element={<SpaceSearchDashboard />} />
            <Route path="/space/:id" element={<div>Space Detail Page</div>} />
          </Routes>
        </MemoryRouter>
      </MotionConfig>
    </QueryClientProvider>,
  );
}

describe("ParkingCard", () => {
  it("renders real metadata, CCTV badge, non-nested Book Now link, and navigates to /space/db_<id>", () => {
    const space = makeSpace();
    const { container } = render(
      <MemoryRouter>
        <ParkingCard space={space} userLocation={null} />
      </MemoryRouter>,
    );

    const link = screen.getByRole("link", {
      name: "View parking details: MG Road Covered Courtyard",
    });
    expect(link).toHaveAttribute("href", "/space/db_space-1");
    expect(container.querySelector("a button")).toBeNull();
    expect(screen.getByText("MG Road Covered Courtyard")).toBeInTheDocument();
    expect(screen.getByText("CCTV")).toBeInTheDocument();
    expect(screen.getByLabelText("Rated 4.5 out of 5 from 12 reviews")).toBeInTheDocument();
    expect(screen.queryByText("Nearby")).toBeNull();
    expect(screen.getByText("Car")).toBeInTheDocument();
    expect(screen.getByText("Bike")).toBeInTheDocument();
    expect(screen.getByText("₹45")).toBeInTheDocument();
    expect(screen.getByText("Book Now")).toBeInTheDocument();
  });

  it("handles long titles/addresses, zero ratings, missing CCTV, and missing/broken images", () => {
    const longTitle =
      "South Extension Part II Underground Multi-Level Secure Residential Parking Bay";
    const longAddress =
      "Plot 48-B, Behind Central Market Lane, Near Community Park Gate 3, New Delhi 110049";

    const { rerender } = render(
      <MemoryRouter>
        <ParkingCard
          space={makeSpace({
            id: "space-2",
            title: longTitle,
            address: longAddress,
            rating: 0,
            reviewCount: 0,
            hasCctv: false,
            imageUrl: null,
          })}
          userLocation={null}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText(longTitle)).toBeInTheDocument();
    expect(screen.getByText(longAddress)).toBeInTheDocument();
    expect(screen.getByText("No reviews yet")).toBeInTheDocument();
    expect(screen.queryByLabelText("Rated 0 out of 5 from 0 reviews")).toBeNull();
    expect(screen.queryByText("CCTV")).toBeNull();
    expect(screen.getByText("No Image Available")).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <ParkingCard
          space={makeSpace({
            id: "space-3",
            imageUrl: "https://cdn.example.com/broken.jpg",
          })}
          userLocation={null}
        />
      </MemoryRouter>,
    );

    const img = screen.getByAltText("MG Road Covered Courtyard");
    fireEvent.error(img);
    expect(screen.getByText("No Image Available")).toBeInTheDocument();
  });
});

describe("SpaceSearchDashboard", () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedGetStates.mockReset();
    mockedGetCitiesByState.mockReset();
    mockedGetStates.mockResolvedValue([{ id: "st-1", name: "Meghalaya" }]);
    mockedGetCitiesByState.mockResolvedValue([{ id: "ct-1", name: "Mankachar" }]);
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders matching results, navigates to space detail, and supports pagination", async () => {
    mockedGet.mockResolvedValueOnce({
      data: {
        items: [makeSpace({ id: "mk-1", title: "Mankachar EV Charging Parking" })],
        totalCount: 14,
        page: 1,
        pageSize: 12,
        totalPages: 2,
      },
    });
    mockedGet.mockResolvedValueOnce({
      data: {
        items: [makeSpace({ id: "mk-2", title: "Mankachar Market Bay" })],
        totalCount: 14,
        page: 2,
        pageSize: 12,
        totalPages: 2,
      },
    });

    renderDashboard("/search?q=Mankachar");

    expect(await screen.findByText("Mankachar EV Charging Parking")).toBeInTheDocument();
    expect(screen.getByText("14 Parking Spaces Found")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "2" }));
    expect(await screen.findByText("Mankachar Market Bay")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("link", { name: /Mankachar Market Bay/i }));
    expect(await screen.findByText("Space Detail Page")).toBeInTheDocument();
  });

  it("shows explicit error alert and never turns API errors into zero results", async () => {
    mockedGet.mockRejectedValueOnce(new Error("Network error"));
    renderDashboard("/search");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Failed to load parking spaces.");
  });

  it("shows empty state message for zero results and preserves clear search", async () => {
    mockedGet.mockResolvedValue({
      data: {
        items: [],
        totalCount: 0,
        page: 1,
        pageSize: 12,
        totalPages: 0,
      },
    });

    renderDashboard("/search?q=NoSuchPlace");
    expect(await screen.findByText("No parking spaces available.")).toBeInTheDocument();
    expect(screen.getByText("0 Parking Spaces Found")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    await waitFor(() => {
      expect(screen.getByLabelText("Search by city, area, or name")).toHaveValue("");
    });
  });

  it("expands Filters panel, wires dependent State -> City dropdowns, and toggles Vehicle Type", async () => {
    mockedGet.mockResolvedValue({
      data: {
        items: [makeSpace()],
        totalCount: 1,
        page: 1,
        pageSize: 12,
        totalPages: 1,
      },
    });

    renderDashboard("/search");
    await screen.findByText("MG Road Covered Courtyard");

    const filtersBtn = screen.getByRole("button", { name: /Filters/i });
    expect(filtersBtn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(filtersBtn);
    expect(filtersBtn).toHaveAttribute("aria-expanded", "true");

    // Select State -> loads City options
    fireEvent.click(await screen.findByRole("button", { name: "Select state" }));
    fireEvent.click(await screen.findByRole("option", { name: "Meghalaya" }));

    await waitFor(() => {
      expect(mockedGetCitiesByState).toHaveBeenCalledWith("st-1");
    });

    const cityBtn = await screen.findByRole("button", { name: "Select city" });
    fireEvent.click(cityBtn);
    fireEvent.click(await screen.findByRole("option", { name: "Mankachar" }));

    const carBtn = screen.getByRole("button", { name: "Car" });
    expect(carBtn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(carBtn);
    expect(carBtn).toHaveAttribute("aria-pressed", "true");

    await waitFor(() => {
      expect(mockedGet).toHaveBeenLastCalledWith("/ParkingSpace/Search", {
        params: {
          page: 1,
          search: undefined,
          cityId: "ct-1",
          vehicleType: VehicleType.Car,
        },
      });
    });
  });

  it("loads states on mount without auto-retrying on Filters toggle and displays an inline error on network failure", async () => {
    mockedGet.mockResolvedValue({
      data: {
        items: [makeSpace()],
        totalCount: 1,
        page: 1,
        pageSize: 12,
        totalPages: 1,
      },
    });
    mockedGetStates.mockRejectedValueOnce(new Error("Network Error"));

    renderDashboard("/search");
    await screen.findByText("MG Road Covered Courtyard");
    await waitFor(() => {
      expect(mockedGetStates).toHaveBeenCalledTimes(1);
    });

    const filtersBtn = screen.getByRole("button", { name: /Filters/i });
    fireEvent.click(filtersBtn);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "Can't reach the server. Check your connection and try again.",
    );

    // Toggling Filters closed and open must not auto-retry getStates
    fireEvent.click(filtersBtn);
    fireEvent.click(filtersBtn);
    expect(mockedGetStates).toHaveBeenCalledTimes(1);
  });
});
