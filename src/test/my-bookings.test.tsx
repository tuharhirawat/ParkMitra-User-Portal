import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import BookingCard from "@/components/booking/BookingCard";
import ActionNote from "@/components/booking/ActionNote";
import ReduceTimeConfirmationModal from "@/components/booking/ReduceTimeConfirmationModal";
import RescheduleBookingDialog from "@/components/booking/RescheduleBookingDialog";
import StarRating from "@/components/booking/StarRating";
import { RefundStatus } from "@/constants/statuses";
import type { Booking } from "@/types/booking";

const baseBooking: Booking = {
  id: "bk-1",
  spaceId: "sp-1",
  spaceTitle: "White Town Covered Parking Lot With Extended Entrance Access",
  spaceAddress: "14 Rue Romain Rolland, White Town, Puducherry 605001",
  spaceLat: 11.933,
  spaceLng: 79.835,
  spaceTimezone: "Asia/Kolkata",
  bookingDate: "2026-12-25",
  startTime: "10:00:00",
  endTime: "12:00:00",
  durationMinutes: 120,
  totalPrice: 240,
  status: "confirmed",
  computedStatus: "upcoming",
  vehicleType: "car",
  vehicleNumber: "PY01AB1234",
  slotLabel: "Slot A-2",
  hasUsedFreeExtension: false,
  isCreatedByAdmin: false,
};

describe("B05: My Bookings components & action visibility rules", () => {
  it("renders upcoming booking metadata, price, and exact allowed actions (Navigate, Reschedule, Cancel)", () => {
    const onCancel = vi.fn();
    const onReschedule = vi.fn();

    render(
      <BookingCard
        booking={{ ...baseBooking, isCreatedByAdmin: true }}
        showActions={true}
        cancelling={null}
        handleCancel={onCancel}
        onReschedule={onReschedule}
      />,
    );

    expect(screen.getByText(baseBooking.spaceTitle)).toBeInTheDocument();
    expect(screen.getByText("Upcoming")).toBeInTheDocument();
    expect(screen.getByText("Created by admin")).toBeInTheDocument();
    expect(screen.getByText(baseBooking.spaceAddress)).toBeInTheDocument();
    expect(screen.getByText("PY01AB1234")).toBeInTheDocument();
    expect(screen.getByText("Slot A-2")).toBeInTheDocument();
    expect(screen.getByText("₹240")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: /Navigate/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Reschedule/i }));
    expect(onReschedule).toHaveBeenCalledTimes(1);

    const cancelBtn = screen.getByRole("button", { name: /Cancel/i });
    expect(cancelBtn).toBeEnabled();
    expect(cancelBtn.className).toContain("text-danger");
    fireEvent.click(cancelBtn);
    expect(onCancel).toHaveBeenCalledWith("bk-1");
  });

  it("renders active booking with Adjust Time and without Cancel or Reschedule", () => {
    render(
      <BookingCard
        booking={{ ...baseBooking, computedStatus: "active" }}
        showActions={true}
        cancelling={null}
        handleCancel={vi.fn()}
        onReschedule={vi.fn()}
      />,
    );

    expect(screen.getByText("Currently Parked")).toBeInTheDocument();
    expect(screen.getByText("Grace Available")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Navigate/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Adjust Time/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Reschedule/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Cancel/i })).toBeNull();
  });

  it("renders cancelled booking refund states independently with no disallowed actions", () => {
    const { rerender } = render(
      <BookingCard
        booking={{
          ...baseBooking,
          computedStatus: "cancelled",
          status: "cancelled",
          refundStatus: RefundStatus.pending,
          refundAmount: 180,
        }}
        showActions={true}
        cancelling={null}
        handleCancel={vi.fn()}
        onReschedule={vi.fn()}
      />,
    );

    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.getByText("Refund of ₹180 is being processed")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Navigate/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Reschedule/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Adjust Time/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /Cancel/i })).toBeNull();

    rerender(
      <BookingCard
        booking={{
          ...baseBooking,
          computedStatus: "cancelled",
          status: "cancelled",
          refundStatus: RefundStatus.refunded,
          refundAmount: 240,
        }}
        showActions={false}
        cancelling={null}
        handleCancel={vi.fn()}
        onReschedule={vi.fn()}
      />,
    );
    expect(screen.getByText("₹240 refunded")).toBeInTheDocument();

    rerender(
      <BookingCard
        booking={{
          ...baseBooking,
          computedStatus: "cancelled",
          status: "cancelled",
          refundStatus: null,
        }}
        showActions={false}
        cancelling={null}
        handleCancel={vi.fn()}
        onReschedule={vi.fn()}
      />,
    );
    expect(screen.getByText("No refund")).toBeInTheDocument();
  });

  it("preserves no-refund warning copy with semantic warning styling in ReduceTimeConfirmationModal", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ReduceTimeConfirmationModal
        data={{
          booking: { durationMinutes: 120 },
          newDuration: 60,
          reducedMinutes: 60,
        }}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    const policyHeading = screen.getByText("No Refund Policy");
    expect(policyHeading.className).toContain("text-warning");
    expect(screen.getByText("Reducing unused time does not generate a refund.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Keep Current Booking" }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Reduce & Continue" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("preserves ActionNote copy with Oxford & Sand warning tokens", () => {
    const { rerender } = render(<ActionNote type="adjust" />);
    expect(screen.getByText(/date and start time can't be changed/i)).toBeInTheDocument();
    expect(screen.getByText("Note:").className).toContain("text-warning");

    rerender(<ActionNote type="reschedule" />);
    expect(screen.getByText(/Future bookings can be rescheduled/i)).toBeInTheDocument();
  });

  it("renders RescheduleBookingDialog with Current Booking summary and active lock rules", () => {
    render(
      <RescheduleBookingDialog
        open={true}
        rescheduleBooking={{ ...baseBooking, computedStatus: "active" }}
        rescheduleSlot={{
          date: new Date("2026-12-25T00:00:00"),
          startTime: "10:00",
          minutes: 120,
        }}
        setRescheduleSlot={vi.fn()}
        setRescheduleMinutes={vi.fn()}
        onClose={vi.fn()}
        prepareRescheduleConfirmation={vi.fn()}
      />,
    );

    expect(screen.getByText("Adjust Booking Time")).toBeInTheDocument();
    expect(screen.getByText("Current Booking")).toBeInTheDocument();
    expect(screen.getByLabelText("Booking Date")).toBeDisabled();
    expect(screen.getByLabelText("Start Time")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Check Price & Availability" })).toBeInTheDocument();
  });

  it("provides keyboard-accessible interactive buttons in StarRating", () => {
    const onChange = vi.fn();
    render(<StarRating rating={3} onChange={onChange} />);

    const fourthStar = screen.getByRole("button", { name: "Rate 4 out of 5" });
    expect(fourthStar).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Rate 3 out of 5" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(fourthStar);
    expect(onChange).toHaveBeenCalledWith(4);
  });
});
