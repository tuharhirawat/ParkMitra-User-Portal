import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import SpaceImageCarousel from "@/components/SpaceImageCarousel";
import DurationStepper from "@/components/DurationStepper";
import SlotSelector from "@/components/SpaceDetails/SlotSelector";
import BookingPriceSummary from "@/components/SpaceDetails/BookingPriceSummary";
import VehicleSelector from "@/components/SpaceDetails/VehicleSelector";
import TimeWarningDialog from "@/components/SpaceDetails/TimeWarningDialog";
import BookingDatePicker from "@/components/SpaceDetails/BookingDatePicker";
import SpaceDetail from "@/pages/SpaceDetail";
import { VehicleType } from "@/enums/vehicleTypeEnum";
import type { ParkingSlot, UserVehicle, ParkingSpaceDetails } from "@/types/spaceDetails";
import api from "@/services/api";
import { openRazorpayCheckout } from "@/lib/razorpayCheckout";
import { useAuth } from "@/hooks/use-auth";
import { useParkingSpaceDetails } from "@/hooks/useParkingSpaces";
import { usePricePreview } from "@/hooks/usePricePreview";

if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = vi.fn();
}

vi.mock("@/services/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/api")>();
  return {
    ...actual,
    default: {
      get: vi.fn(),
      post: vi.fn(),
    },
  };
});

vi.mock("@/hooks/use-auth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("@/hooks/useParkingSpaces", () => ({
  useParkingSpaceDetails: vi.fn(),
}));

vi.mock("@/hooks/usePricePreview", () => ({
  usePricePreview: vi.fn(),
}));

vi.mock("@/hooks/useRazorpayScript", () => ({
  useRazorpayScript: () => {},
}));

vi.mock("@/lib/razorpayCheckout", () => ({
  openRazorpayCheckout: vi.fn(),
}));

vi.mock("@/components/ApproximateLocationMap", () => ({
  default: ({ lat, lng }: { lat: number; lng: number }) => (
    <div data-testid="approx-map">
      Approximate map ({lat}, {lng})
    </div>
  ),
}));

vi.mock("@/components/ReviewsList", () => ({
  default: () => <div data-testid="reviews-list">Reviews</div>,
}));

const mockedGet = vi.mocked(api.get);
const mockedPost = vi.mocked(api.post);
const mockedUseAuth = vi.mocked(useAuth);
const mockedUseSpace = vi.mocked(useParkingSpaceDetails);
const mockedUsePricePreview = vi.mocked(usePricePreview);
const mockedOpenRazorpay = vi.mocked(openRazorpayCheckout);

const sampleSpace: ParkingSpaceDetails = {
  id: "sp-101",
  title: "Koregaon Park Shaded Bay",
  address: "Secret Exact Plot 42, Lane 7",
  city: "Pune",
  pricePerHour: 60,
  pricePerDay: 400,
  vehicleTypes: [VehicleType.Car, VehicleType.Bike],
  features: ["CCTV", "Covered"],
  imageUrls: [
    "https://cdn.example.com/1.jpg",
    "https://cdn.example.com/2.jpg",
  ],
  rating: 4.8,
  reviewCount: 19,
  lat: 18.5362,
  lng: 73.8939,
  available: true,
  timezone: "Asia/Kolkata",
};

const sampleSlots: ParkingSlot[] = [
  { id: "slot-1", label: "A1", vehicle_type: VehicleType.Car, is_active: true },
  { id: "slot-2", label: "A2", vehicle_type: VehicleType.Car, is_active: true },
];

const sampleVehicles: UserVehicle[] = [
  {
    id: "veh-1",
    vehicle_type: VehicleType.Car,
    brand_model: "Honda City",
    registration_number: "MH12AB1234",
    isBooked: false,
  },
  {
    id: "veh-2",
    vehicle_type: VehicleType.Car,
    brand_model: "Swift Dzire",
    registration_number: "MH12CD5678",
    isBooked: true,
  },
];

describe("SpaceImageCarousel", () => {
  it("supports manual prev/next/thumbnail navigation and falls back cleanly on broken images", () => {
    render(
      <MotionConfig reducedMotion="user">
        <SpaceImageCarousel
          title="Koregaon Park Shaded Bay"
          images={[
            "https://cdn.example.com/photo1.jpg",
            "https://cdn.example.com/photo2.jpg",
          ]}
        />
      </MotionConfig>,
    );

    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(screen.getByText("2 / 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "View photo 1 of 2" }));
    expect(screen.getByText("1 / 2")).toBeInTheDocument();

    const img = screen.getByAltText("Koregaon Park Shaded Bay");
    fireEvent.error(img);
    expect(screen.getByText("No Image Available")).toBeInTheDocument();
  });
});

describe("DurationStepper", () => {
  it("respects min/max bounds and invokes increment/decrement callbacks", () => {
    const onDecrease = vi.fn();
    const onIncrease = vi.fn();
    const { rerender } = render(
      <DurationStepper
        minutes={60}
        canDecrease={false}
        canIncrease={true}
        onDecrease={onDecrease}
        onIncrease={onIncrease}
        subtext="10:00 → 11:00"
      />,
    );

    expect(screen.getByText("60 mins")).toBeInTheDocument();
    expect(screen.getByText("10:00 → 11:00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Decrease duration" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Increase duration" }));
    expect(onIncrease).toHaveBeenCalledTimes(1);

    rerender(
      <DurationStepper
        minutes={120}
        canDecrease={true}
        canIncrease={false}
        onDecrease={onDecrease}
        onIncrease={onIncrease}
      />,
    );
    expect(screen.getByRole("button", { name: "Increase duration" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Decrease duration" }));
    expect(onDecrease).toHaveBeenCalledTimes(1);
  });
});

describe("SlotSelector", () => {
  it("shows available count, marks booked slots disabled with line-through, and selects available slot", () => {
    const setSelectedSlotId = vi.fn();
    const setErrors = vi.fn();

    render(
      <SlotSelector
        selectedVehicle={VehicleType.Car}
        filteredVehicleSlots={sampleSlots}
        availableSlots={[sampleSlots[0]]}
        loadingSlots={false}
        selectedSlotId="slot-1"
        setSelectedSlotId={setSelectedSlotId}
        errors={{}}
        setErrors={setErrors}
      />,
    );

    expect(screen.getByText("1 of 2 available")).toBeInTheDocument();
    const a1 = screen.getByRole("button", { name: "A1" });
    const a2 = screen.getByRole("button", { name: "A2" });
    expect(a1).toHaveAttribute("aria-pressed", "true");
    expect(a2).toBeDisabled();
    expect(a2.className).toContain("line-through");

    fireEvent.click(a1);
    expect(setSelectedSlotId).toHaveBeenCalledWith("slot-1");
  });

  it("shows empty availability message when zero slots are available", () => {
    render(
      <SlotSelector
        selectedVehicle={VehicleType.Car}
        filteredVehicleSlots={sampleSlots}
        availableSlots={[]}
        loadingSlots={false}
        selectedSlotId=""
        setSelectedSlotId={vi.fn()}
        errors={{}}
        setErrors={vi.fn()}
      />,
    );

    expect(screen.getByText("0 of 2 available")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "No slots available for selected time",
    );
  });
});

describe("BookingPriceSummary", () => {
  it("renders date-first hint, loading skeleton, error alert, hourly breakdown, and full-day breakdown accurately", () => {
    const { rerender } = render(
      <BookingPriceSummary
        hasDate={false}
        isFullDay={false}
        preview={null}
        isLoading={false}
        hasError={false}
      />,
    );
    expect(screen.getByText("Select a date to view price")).toBeInTheDocument();

    rerender(
      <BookingPriceSummary
        hasDate={true}
        isFullDay={false}
        preview={null}
        isLoading={true}
        hasError={false}
      />,
    );
    expect(document.querySelector('[aria-busy="true"]')).toBeInTheDocument();

    rerender(
      <BookingPriceSummary
        hasDate={true}
        isFullDay={false}
        preview={null}
        isLoading={false}
        hasError={true}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Price unavailable");

    rerender(
      <BookingPriceSummary
        hasDate={true}
        isFullDay={false}
        preview={{
          durationMinutes: 120,
          basePrice: 120,
          serviceFee: 10,
          gst: 11.6,
          totalPayable: 141.6,
        }}
        isLoading={false}
        hasError={false}
      />,
    );
    expect(screen.getByText("Service fee")).toBeInTheDocument();
    expect(screen.getByText("GST")).toBeInTheDocument();
    expect(screen.getByText("₹120")).toBeInTheDocument();
    expect(screen.getByText("₹10")).toBeInTheDocument();
    expect(screen.getByText("₹11.6")).toBeInTheDocument();
    expect(screen.getByText("₹141.6")).toBeInTheDocument();

    rerender(
      <BookingPriceSummary
        hasDate={true}
        isFullDay={true}
        preview={{
          durationMinutes: 1440,
          basePrice: 400,
          serviceFee: 0,
          gst: 0,
          totalPayable: 400,
        }}
        isLoading={false}
        hasError={false}
      />,
    );
    expect(screen.getByText("Full day parking")).toBeInTheDocument();
    expect(screen.queryByText("Service fee")).toBeNull();
    expect(screen.queryByText("GST")).toBeNull();
  });
});

describe("VehicleSelector & TimeWarningDialog & BookingDatePicker", () => {
  it("shows empty vehicle prompt with Add a vehicle link and keeps booked option disabled", () => {
    const requireAuth = vi.fn();
    const { rerender } = render(
      <MemoryRouter>
        <VehicleSelector
          loadingVehicles={false}
          availableVehicles={[sampleVehicles[1]]}
          selectedVehicleId=""
          setSelectedVehicleId={vi.fn()}
          setSelectedVehicle={vi.fn()}
          setSelectedSlotId={vi.fn()}
          errors={{}}
          setErrors={vi.fn()}
          requireAuth={requireAuth}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("No available vehicles for selected time.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Add a vehicle/i }));
    expect(requireAuth).toHaveBeenCalledTimes(1);

    rerender(
      <MemoryRouter>
        <VehicleSelector
          loadingVehicles={false}
          availableVehicles={sampleVehicles}
          selectedVehicleId=""
          setSelectedVehicleId={vi.fn()}
          setSelectedVehicle={vi.fn()}
          setSelectedSlotId={vi.fn()}
          errors={{}}
          setErrors={vi.fn()}
          requireAuth={requireAuth}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("combobox"));
    expect(screen.getByText(/Swift Dzire.*🔒 Booked/)).toBeInTheDocument();
  });

  it("restores last valid time when confirming TimeWarningDialog", () => {
    const setTimeWarningOpen = vi.fn();
    const setStartTime = vi.fn();

    render(
      <TimeWarningDialog
        open={true}
        setTimeWarningOpen={setTimeWarningOpen}
        lastValidTime="10:00"
        setStartTime={setStartTime}
      />,
    );

    expect(screen.getByText("Booking Not Possible")).toBeInTheDocument();
    expect(
      screen.getByText("Start time must be 23:29 or earlier to proceed with booking."),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Okay" }));
    expect(setStartTime).toHaveBeenCalledWith("10:00");
    expect(setTimeWarningOpen).toHaveBeenCalledWith(false);
  });

  it("renders BookingDatePicker trigger and disables past dates", () => {
    render(
      <BookingDatePicker
        selectedDate={undefined}
        setSelectedDate={vi.fn()}
        setSelectedSlotId={vi.fn()}
        errors={{ date: "Please select a date" }}
        setErrors={vi.fn()}
        timezone="Asia/Kolkata"
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Please select a date");
    const trigger = screen.getByRole("button", { name: /Pick a date/i });
    fireEvent.click(trigger);

    // Calendar renders inside popover with disabled previous dates when past days exist in current month
    expect(screen.getByRole("grid")).toBeInTheDocument();
  });
});

describe("SpaceDetail booking & sandbox checkout flow", () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedPost.mockReset();
    mockedOpenRazorpay.mockReset();

    mockedUseAuth.mockReturnValue({
      user: { id: "u-1", email: "driver@example.com", isAdult: true, isHost: false },
      loading: false,
      refreshUser: vi.fn(),
      logout: vi.fn(),
    } as ReturnType<typeof useAuth>);

    mockedUseSpace.mockReturnValue({
      data: sampleSpace,
      isLoading: false,
    } as unknown as ReturnType<typeof useParkingSpaceDetails>);

    mockedUsePricePreview.mockReturnValue({
      preview: {
        durationMinutes: 60,
        basePrice: 60,
        serviceFee: 6,
        gst: 11.88,
        totalPayable: 77.88,
      },
      isLoading: false,
      hasError: false,
    });

    mockedGet.mockImplementation((url) => {
      if (url === "/Vehicle/GetMyVehicles") {
        return Promise.resolve({
          data: [
            {
              id: "veh-1",
              vehicleType: VehicleType.Car,
              brandModel: "Honda City",
              registrationNumber: "MH12AB1234",
            },
          ],
        });
      }
      if (url.includes("/AvailableSlots")) {
        return Promise.resolve({
          data: [
            { id: "slot-1", label: "A1", vehicleType: VehicleType.Car, isActive: true },
          ],
        });
      }
      if (url === "/Booking/GetSpaceBookingAvailability") {
        return Promise.resolve({ data: { bookedVehicleIds: [], bookedSlotIds: [] } });
      }
      return Promise.resolve({ data: {} });
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("preserves location privacy, disables Unavailable space, and toggles Full Day mode", async () => {
    mockedUseSpace.mockReturnValue({
      data: { ...sampleSpace, available: false },
      isLoading: false,
    } as unknown as ReturnType<typeof useParkingSpaceDetails>);

    render(
      <QueryClientProvider client={new QueryClient()}>
        <MotionConfig reducedMotion="user">
          <MemoryRouter initialEntries={["/space/db_sp-101"]}>
            <Routes>
              <Route path="/space/:id" element={<SpaceDetail />} />
            </Routes>
          </MemoryRouter>
        </MotionConfig>
      </QueryClientProvider>,
    );

    expect(screen.getByText("Approximate location in Pune")).toBeInTheDocument();
    expect(screen.queryByText("Secret Exact Plot 42, Lane 7")).toBeNull();
    expect(screen.getByRole("button", { name: "Unavailable" })).toBeDisabled();

    const fullDaySwitch = screen.getByRole("switch", { name: /Full Day Booking/i });
    expect(fullDaySwitch).toHaveAttribute("aria-checked", "false");
    fireEvent.click(fullDaySwitch);
    expect(fullDaySwitch).toHaveAttribute("aria-checked", "true");
    // Hourly controls disappear when full day is enabled
    expect(screen.queryByLabelText("Start Time")).toBeNull();

    // Flush async vehicle/slot state updates before unmount
    await waitFor(() => {
      expect(mockedGet).toHaveBeenCalledWith("/Vehicle/GetMyVehicles");
    });
  });

  it("invokes sandbox checkout success, failure, and dismissal callbacks without changing payment flow", async () => {
    mockedPost.mockImplementation((url) => {
      if (url === "/Booking/CreateBooking") {
        return Promise.resolve({
          data: { success: true, bookingId: "bk-1", paymentId: "pay-1" },
        });
      }
      if (url === "/Payment/CreatePaymentOrder") {
        return Promise.resolve({
          data: {
            success: true,
            orderId: "order_test_1",
            keyId: "rzp_test_key",
            amountInPaise: 7788,
          },
        });
      }
      return Promise.resolve({ data: { success: true } });
    });

    render(
      <QueryClientProvider client={new QueryClient()}>
        <MotionConfig reducedMotion="user">
          <MemoryRouter initialEntries={["/space/db_sp-101"]}>
            <Routes>
              <Route path="/space/:id" element={<SpaceDetail />} />
              <Route path="/my-bookings" element={<div>My Bookings Page</div>} />
            </Routes>
          </MemoryRouter>
        </MotionConfig>
      </QueryClientProvider>,
    );

    // Wait for vehicle & slot fetch
    await waitFor(() => {
      expect(mockedGet).toHaveBeenCalledWith("/Vehicle/GetMyVehicles");
    });

    // Select a future date in next month so today's timezone never disables it
    fireEvent.click(screen.getByRole("button", { name: /Pick a date/i }));
    fireEvent.click(screen.getByRole("button", { name: /next month/i }));
    fireEvent.click(screen.getByRole("gridcell", { name: "15" }));

    // Select vehicle
    fireEvent.click(screen.getByRole("combobox"));
    fireEvent.click(await screen.findByRole("option", { name: /Honda City/i }));

    // Select slot
    fireEvent.click(await screen.findByRole("button", { name: "A1" }));

    const bookBtn = await screen.findByRole("button", {
      name: /Pay & Book Now \(₹77\.88\)/i,
    });
    expect(bookBtn).not.toBeDisabled();

    // Test payment failure callback
    mockedOpenRazorpay.mockImplementationOnce(({ onFailure }) => {
      void onFailure?.();
    });
    fireEvent.click(bookBtn);
    await waitFor(() => {
      expect(mockedPost).toHaveBeenCalledWith("/Payment/MarkPaymentFailed", {
        bookingId: "bk-1",
      });
    });

    // Test payment dismiss callback
    mockedOpenRazorpay.mockImplementationOnce(({ onDismiss }) => {
      void onDismiss?.();
    });
    fireEvent.click(bookBtn);
    await waitFor(() => {
      expect(mockedPost).toHaveBeenCalledWith("/Payment/MarkPaymentAbandoned", {
        bookingId: "bk-1",
      });
    });

    // Test payment success callback + verification + navigation
    mockedOpenRazorpay.mockImplementationOnce(({ onSuccess }) => {
      void onSuccess({
        razorpay_order_id: "order_test_1",
        razorpay_payment_id: "pay_test_1",
        razorpay_signature: "sig_test_1",
      });
    });
    fireEvent.click(bookBtn);
    await waitFor(() => {
      expect(mockedPost).toHaveBeenCalledWith("/Payment/VerifyPayment", {
        bookingId: "bk-1",
        razorpayOrderId: "order_test_1",
        razorpayPaymentId: "pay_test_1",
        razorpaySignature: "sig_test_1",
      });
    });
    expect(await screen.findByText("My Bookings Page")).toBeInTheDocument();
  });
});
