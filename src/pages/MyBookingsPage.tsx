import { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ReduceTimeConfirmationModal from "@/components/booking/ReduceTimeConfirmationModal";
import RescheduleConfirmationModal from "@/components/booking/RescheduleConfirmationModal";
import api, { getErrorMessage } from "@/services/api";
import RescheduleBookingDialog from "@/components/booking/RescheduleBookingDialog";
import BookingCard from "@/components/booking/BookingCard";
import CompletedBookingActions from "@/components/booking/CompletedBookingActions";
import MyBookingsToolbar from "@/components/booking/MyBookingsToolbar";
import { useRazorpayScript } from "@/hooks/useRazorpayScript";
import { useMyBookings } from "@/hooks/useMyBookings";
import { openRazorpayCheckout } from "@/lib/razorpayCheckout";
import { RescheduleTimeSlot } from "@/viewTypes/bookingUi";
import { MAX_DAY_MINUTES } from "@/constants/bookingConstants";
import {
  BookingTab,
  HistoryFilter,
  MyBookingsSort,
  RefundFilter,
  SortDirection,
} from "@/constants/statuses";
import { clampDurationToStart, calculateGraceToggle } from "@/lib/bookingHelpers";
import {
  Booking,
  CancelPreview,
  MyBookingsTabState,
  MySpaceBookingReview,
  RescheduleConfirmation,
} from "@/types/booking";
import BookingPagination from "@/components/booking/BookingPagination";
import { toMinutes, addMinutesToTime, formatTimeForDB, getAppNow } from "@/lib/time";
import BookingCardSkeleton from "@/components/SkeletonLoaders/BookingCardSkeleton";

const formatRupees = (n: number) =>
  `₹${Number(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const createDefaultTabState = (): MyBookingsTabState => ({
  search: "",
  sortBy: MyBookingsSort.created,
  sortOrder: SortDirection.desc,
  vehicleType: "",
  dateFrom: "",
  dateTo: "",
  historyFilter: HistoryFilter.all,
  refund: RefundFilter.all,
  page: 1,
});

const hasActiveFilters = (tab: BookingTab, state: MyBookingsTabState) =>
  Boolean(
    state.search ||
      state.vehicleType ||
      state.dateFrom ||
      state.dateTo ||
      (tab === BookingTab.history &&
        (state.historyFilter !== HistoryFilter.all ||
          state.refund !== RefundFilter.all)),
  );

const MyBookingsPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const userId = user?.userId ?? null;
  useRazorpayScript();

  const [cancelling, setCancelling] = useState<string | null>(null);
  const [cancelBookingId, setCancelBookingId] = useState<string | null>(null);
  const [cancelPreview, setCancelPreview] = useState<CancelPreview | null>(null);
  const [cancelPreviewLoading, setCancelPreviewLoading] = useState(false);
  const [cancelPreviewError, setCancelPreviewError] = useState<string | null>(null);

  const [spaceReviews, setSpaceReviews] = useState<Record<string, MySpaceBookingReview>>({});
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<BookingTab>(BookingTab.active);
  const [tabStates, setTabStates] = useState<Record<BookingTab, MyBookingsTabState>>({
    [BookingTab.active]: createDefaultTabState(),
    [BookingTab.history]: createDefaultTabState(),
  });

  const [activeCount, setActiveCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [cancelledCount, setCancelledCount] = useState(0);
  const [loadingCounts, setLoadingCounts] = useState(true);

  const activeState = tabStates[BookingTab.active];
  const historyState = tabStates[BookingTab.history];

  const activeQuery = useMyBookings(
    BookingTab.active,
    activeState,
    Boolean(userId) && activeTab === BookingTab.active,
  );
  const historyQuery = useMyBookings(
    BookingTab.history,
    historyState,
    Boolean(userId) && activeTab === BookingTab.history,
  );

  const currentQuery = activeTab === BookingTab.active ? activeQuery : historyQuery;
  const bookings = useMemo(() => currentQuery.data?.items ?? [], [currentQuery.data?.items]);

  const updateTabState = useCallback(
    (tab: BookingTab, patch: Partial<MyBookingsTabState>) => {
      setTabStates((prev) => ({
        ...prev,
        [tab]: { ...prev[tab], ...patch },
      }));
    },
    [],
  );

  const clearTabFilters = useCallback((tab: BookingTab) => {
    setTabStates((prev) => ({
      ...prev,
      [tab]: {
        ...createDefaultTabState(),
        sortBy: prev[tab].sortBy,
        sortOrder: prev[tab].sortOrder,
      },
    }));
  }, []);

  const historyCount =
    historyState.historyFilter === HistoryFilter.completed
      ? completedCount
      : historyState.historyFilter === HistoryFilter.cancelled
        ? cancelledCount
        : completedCount + cancelledCount;

  // Reschedule state
  const [reschedulingId, setReschedulingId] = useState<string | null>(null);
  const [rescheduleLoading, setRescheduleLoading] = useState(false);
  const [rescheduleConfirmation, setRescheduleConfirmation] = useState<RescheduleConfirmation | null>(null);
  const [rescheduleSlot, setRescheduleSlot] = useState<RescheduleTimeSlot>({
    date: undefined,
    startTime: "",
    minutes: 0,
  });
  const { date: rescheduleDate, startTime: rescheduleStartTime, minutes: rescheduleMinutes } = rescheduleSlot;

  const setRescheduleMinutes: React.Dispatch<React.SetStateAction<number>> = (value) => {
    setRescheduleSlot(slot => ({
      ...slot,
      minutes: typeof value === "function" ? (value as (prev: number) => number)(slot.minutes) : value,
    }));
  };

  const [reduceConfirmation, setReduceConfirmation] = useState<{
    booking: Booking;
    reducedMinutes: number;
    newDuration: number;
    rescheduleDate: Date;
    startTime: string;
    endTime: string;
  } | null>(null);

  const fetchCounts = useCallback(async () => {
    if (!userId) return;

    setLoadingCounts(true);

    try {
      const { data } = await api.get(
        "/Booking/GetMySpaceBookingsCount"
      );

      setActiveCount(data?.active ?? 0);
      setCompletedCount(data?.completed ?? 0);
      setCancelledCount(data?.cancelled ?? 0);
    } catch (err) {
      console.error("Failed to load booking counts:", err);

      setActiveCount(0);
      setCompletedCount(0);
      setCancelledCount(0);
    } finally {
      setLoadingCounts(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchCounts();
  }, [fetchCounts]);

  const fetchBookings = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
  }, [queryClient]);

  useEffect(() => {
    if (currentQuery.isError) {
      toast.error(getErrorMessage(currentQuery.error));
    }
  }, [currentQuery.isError, currentQuery.error]);

  useEffect(() => {
    const completedSpaceIds = [
      ...new Set(
        bookings
          .filter((b) => b.computedStatus === "completed")
          .map((b) => b.spaceId)
          .filter(Boolean)
      ),
    ];

    if (completedSpaceIds.length === 0) {
      setSpaceReviews({});
      setReviewsLoading(false);
      return;
    }

    const fetchReviews = async () => {
      setReviewsLoading(true);

      try {
        const params = new URLSearchParams();

        completedSpaceIds.forEach((spaceId: string) => {
          params.append("spaceIds", spaceId);
        });

        const reviewResponse = await api.get(
          `/Review/user/spacebooking/reviews?${params.toString()}`
        );

        const reviewMap: Record<string, MySpaceBookingReview> = {};

        (reviewResponse.data || []).forEach(
          (review: MySpaceBookingReview) => {
            reviewMap[review.spaceId] = review;
          }
        );

        setSpaceReviews(reviewMap);
      } catch (reviewError) {
        console.error("Failed to load space reviews:", reviewError);
        setSpaceReviews({});
      } finally {
        setReviewsLoading(false);
      }
    };

    fetchReviews();
  }, [bookings]);

  const refreshBookingState = useCallback(async () => {
    await Promise.all([fetchBookings(), fetchCounts()]);

    setReschedulingId(null);
    setRescheduleConfirmation(null);
    setRescheduleSlot({ date: undefined, startTime: "", minutes: 0 });
  }, [fetchBookings, fetchCounts]);

  const handleConfirmReduce = () => {
    if (!reduceConfirmation) return;

    const { rescheduleDate, startTime } = reduceConfirmation;

    setRescheduleSlot(slot => ({
      ...slot,
      date: rescheduleDate,
      startTime
    }));
    setReduceConfirmation(null);
    prepareRescheduleConfirmation(reduceConfirmation.booking, true);
  };

  const handleOpenCancel = async (id: string) => {
    setCancelBookingId(id);
    setCancelPreview(null);
    setCancelPreviewError(null);
    setCancelPreviewLoading(true);

    try {
      const { data } = await api.get<CancelPreview>(`/Booking/CancelPreview/${id}`);
      setCancelPreview(data);
    } catch (err: unknown) {
      setCancelPreviewError(getErrorMessage(err));
    } finally {
      setCancelPreviewLoading(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelBookingId) return;
    const id = cancelBookingId;
    setCancelling(id);

    try {
      const response = await api.post<{
        success?: boolean;
        message?: string;
        refundPercent?: number;
        refundAmount?: number;
      }>(`/Booking/Cancel/${id}`);

      const data = response.data;
      if (data?.success === false) {
        toast.error(data.message || "Something went wrong. Please try again.");
        setCancelBookingId(null);
        await Promise.all([fetchBookings(), fetchCounts()]);
        return;
      }

      toast.success(data?.message || "Booking cancelled");
      setCancelBookingId(null);

      await Promise.all([fetchBookings(), fetchCounts()]);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
      setCancelBookingId(null);
      await Promise.all([fetchBookings(), fetchCounts()]);
    } finally {
      setCancelling(null);
    }
  };

  const handleOpenReschedule = (booking: Booking) => {
    const startTime = booking.startTime?.slice(0, 5) || "";
    setReschedulingId(booking.id);
    setRescheduleSlot({
      date: parseISO(booking.bookingDate!),
      startTime,
      minutes: clampDurationToStart(startTime, booking.durationMinutes),
    });
  };

  const handleCloseReschedule = () => {
    setReschedulingId(null);
    setRescheduleSlot(slot => ({
      ...slot,
      date: rescheduleBooking ? parseISO(rescheduleBooking.bookingDate!) : undefined,
      startTime: "",
    }));
  };

  const prepareRescheduleConfirmation = async (booking: Booking, skipReductionWarning = false) => {
    if (!rescheduleDate || !rescheduleStartTime || !rescheduleMinutes) {
      toast.error("Please fill all reschedule fields");
      return;
    }

    if (rescheduleMinutes <= 0) {
      toast.error("Invalid duration");
      return;
    }

    const computedEndTime = addMinutesToTime(rescheduleStartTime, rescheduleMinutes, MAX_DAY_MINUTES);

    // BLOCK past date/time (FINAL GUARD)
    if (rescheduleDate && rescheduleStartTime) {
      const now = getAppNow(booking.spaceTimezone);
      now.setSeconds(0, 0);

      const isActive = booking.computedStatus === "active";

      if (isActive) {
        // Start is fixed & already in the past — expected for an active booking.
        // Only the new end time needs to still be in the future.
        const [eh, em] = computedEndTime.split(":").map(Number);
        const selectedEnd = new Date(rescheduleDate);
        selectedEnd.setHours(eh, em, 0, 0);

        if (selectedEnd <= now) {
          toast.error("End time must be after the current time");
          return;
        }
      } else {
        const [h, m] = rescheduleStartTime.split(":").map(Number);
        const selected = new Date(rescheduleDate);
        selected.setHours(h, m, 0, 0);

        if (selected < now) {
          toast.error("You cannot reschedule to a past time");
          return;
        }
      }
    }

    const startMinutes = toMinutes(rescheduleStartTime);
    const proposedDurationMinutes = rescheduleMinutes;
    const endMinutes = toMinutes(computedEndTime);

    const isSameAsCurrent =
      rescheduleStartTime === (booking.startTime || "").slice(0, 5) &&
      computedEndTime === (booking.endTime || "").slice(0, 5) &&
      format(rescheduleDate, "yyyy-MM-dd") === booking.bookingDate;

    if (isSameAsCurrent) {
      toast.error("No changes detected. Please select different time.");
      return;
    }

    if (endMinutes <= startMinutes) {
      toast.error("End time must be after start time");
      return;
    }

    const currentDurationMinutes = booking.durationMinutes;

    if ((proposedDurationMinutes < currentDurationMinutes) && !skipReductionWarning) {
      setReduceConfirmation({
        booking,
        reducedMinutes: currentDurationMinutes - proposedDurationMinutes,
        newDuration: proposedDurationMinutes,
        rescheduleDate,
        startTime: rescheduleStartTime,
        endTime: computedEndTime,
      });
      return;
    }

    try {
      const response = await api.post("/Booking/PreviewReschedule", {
        bookingId: booking.id,
        bookingDate: format(rescheduleDate, "yyyy-MM-dd"),
        startTime: formatTimeForDB(rescheduleStartTime),
        endTime: formatTimeForDB(computedEndTime),
        applyGraceExtension: rescheduleConfirmation?.applyGraceExtension ?? false
      });

      const result = response.data;

      if (!result.success) {
        toast.error(result.message ?? "Unable to reschedule.");
        return;
      }

      setRescheduleConfirmation({
        bookingId: booking.id,
        paymentId: result.paymentId,
        extraMinutes: result.extraMinutes,
        extraCost: result.totalPayable,
        newTotalPrice: result.newBookingTotal,
        canUseFreeExtension: result.canUseFreeExtension,
        pricePerHour: result.pricePerHour,
        rescheduleDate,
        rescheduleStartTime,
        rescheduleEndTime: computedEndTime,
        isPaidExtension: result.paymentRequired,
        freeMinutesApplied: result.freeMinutesApplied,
        nextFreeExtensionMinutesUsed: result.nextFreeExtensionMinutesUsed,
        nextHasUsedFreeExtension: result.nextHasUsedFreeExtension,
        type: "reschedule",
        parkingExtensionCost: result.parkingExtensionCost,
        serviceFee: result.serviceFee,
        gst: result.gst,
        graceDiscount: result.graceDiscount,
        graceApplied: result.graceApplied,
        applyGraceExtension: result.graceApplied,
        currentBookingPrice: result.currentBookingPrice,
        baseTotalPayable: result.totalPayable,
        baseParkingExtensionCost: result.parkingExtensionCost,
        originalDate: booking.bookingDate,
        originalStartTime: booking.startTime,
        originalEndTime: booking.endTime,
      });
    }
    catch (err: unknown) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleGraceToggle = (enabled: boolean) => {
    if (!rescheduleConfirmation) return;

    setRescheduleConfirmation(prev => {
      if (!prev) return prev;
      return { ...prev, ...calculateGraceToggle(prev, enabled) };
    });
  };

  const handleReschedulePayment = async (confirmation: RescheduleConfirmation, booking: Booking) => {
    try {
      const paymentId = confirmation.paymentId;
      if (!paymentId) {
        throw new Error("Payment not found.");
      }

      const orderResponse = await api.post("/Payment/CreatePaymentOrder", { paymentId });
      const orderData = orderResponse.data;

      if (!orderData?.orderId) {
        throw new Error("Failed to create payment order");
      }

      setRescheduleConfirmation(null);
      setReschedulingId(null);

      document.body.style.pointerEvents = "auto";

      // Delay lets the dialog finish closing before Razorpay opens —
      // avoids a pointer-events/z-index race with the Radix overlay.
      setTimeout(() => {
        requestAnimationFrame(() => {
          openRazorpayCheckout({
            order: {
              orderId: orderData.orderId,
              keyId: orderData.keyId,
              amountInPaise: orderData.amountInPaise,
            },
            description: `Parking ${confirmation.type}: ${booking.spaceTitle}`,
            email: user?.email,
            onSuccess: async (response) => {
              try {
                const verifyResponse = await api.post("/Payment/VerifyPayment", {
                  bookingId: booking.id,
                  razorpayOrderId: response.razorpay_order_id,
                  razorpayPaymentId: response.razorpay_payment_id,
                  razorpaySignature: response.razorpay_signature,
                });

                if (!verifyResponse.data.success) {
                  toast.error(verifyResponse.data.message ?? "Payment verification failed.");
                } else {
                  const confirmResponse = await api.post("/Booking/ConfirmReschedule", {
                    bookingId: booking.id,
                    bookingDate: format(confirmation.rescheduleDate, "yyyy-MM-dd"),
                    startTime: formatTimeForDB(confirmation.rescheduleStartTime),
                    endTime: formatTimeForDB(confirmation.rescheduleEndTime),
                    applyGraceExtension: confirmation.applyGraceExtension,
                  });

                  if (!confirmResponse.data.success) {
                    toast.error(confirmResponse.data.message);
                    return;
                  }

                  toast.success(
                    `Booking ${confirmation.type === "extend" ? "extended" : "rescheduled"} successfully!`
                  );
                  await refreshBookingState();
                }
              } catch (err: unknown) {
                toast.error(getErrorMessage(err));
              }
              setRescheduleLoading(false);
            },
            onFailure: async () => {
              await api.post("/Payment/MarkPaymentFailed", { bookingId: booking.id });
              toast.error("Payment failed");
              setRescheduleLoading(false);
            },
            onDismiss: async () => {
              await api.post("/Payment/MarkPaymentAbandoned", { bookingId: booking.id });
              setRescheduleLoading(false);
            },
          });
        });
      }, 150);
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
      setRescheduleLoading(false);
    }
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleConfirmation) return;
    setRescheduleLoading(true);

    const booking = bookings.find(b => b.id === rescheduleConfirmation.bookingId);
    if (!booking) {
      setRescheduleLoading(false);
      return;
    }

    try {
      const response = await api.post("/Booking/ConfirmReschedule", {
        bookingId: booking.id,
        bookingDate: format(
          rescheduleConfirmation.rescheduleDate,
          "yyyy-MM-dd"
        ),
        startTime: formatTimeForDB(
          rescheduleConfirmation.rescheduleStartTime
        ),
        endTime: formatTimeForDB(
          rescheduleConfirmation.rescheduleEndTime
        ),
        applyGraceExtension: rescheduleConfirmation.applyGraceExtension
      });

      const result = response.data;

      if (!result.paymentRequired) {
        toast.success("Booking rescheduled successfully!");

        await refreshBookingState();
        return;
      }

      await handleReschedulePayment(
        {
          ...rescheduleConfirmation,
          paymentId: result.paymentId
        },
        booking
      );
    }
    catch (err: unknown) {
      toast.error(getErrorMessage(err));
    }
    finally {
      setRescheduleLoading(false);
    }
  };

  const rescheduleBooking = useMemo(
    () => bookings.find(b => b.id === reschedulingId),
    [bookings, reschedulingId]
  );

  const rescheduleTimezone = rescheduleBooking?.spaceTimezone;

  const renderBookingCard = (booking: Booking, showActions: boolean) => {

    return (
      <div key={booking.id} className={`bg-card rounded-2xl p-6 card-shadow flex flex-col gap-4 ${booking.computedStatus === "active" ? "ring-2 ring-green-500/30" : ""}`}>
        <BookingCard
          booking={booking}
          showActions={showActions}
          cancelling={cancelling}
          handleCancel={handleOpenCancel}
          onReschedule={handleOpenReschedule}
        />

        {booking.computedStatus === "completed" && (
          <CompletedBookingActions
            booking={booking}
            existingReview={spaceReviews[booking.spaceId]}
            reviewsLoading={reviewsLoading}
            onReviewSaved={(review) => {
              setSpaceReviews((prev) => ({
                ...prev,
                [booking.spaceId]: review,
              }));
            }}
          />
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <div>
        <div className="container mx-auto px-4">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-foreground mb-8">My Bookings</h1>

          <Tabs
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as BookingTab)}
            className="space-y-6"
          >
            <TabsList className="grid w-full max-w-md grid-cols-2">
              <TabsTrigger value={BookingTab.active} className="tabular-nums gap-1.5">
                <span>Active</span>
                {loadingCounts ? (
                  <span className="text-xs text-muted-foreground" aria-label="Loading active count">
                    (Loading)
                  </span>
                ) : (
                  <span>({activeCount})</span>
                )}
              </TabsTrigger>

              <TabsTrigger value={BookingTab.history} className="tabular-nums gap-1.5">
                <span>History</span>
                {loadingCounts ? (
                  <span className="text-xs text-muted-foreground" aria-label="Loading history count">
                    (Loading)
                  </span>
                ) : (
                  <span>({historyCount})</span>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value={BookingTab.active}>
              <MyBookingsToolbar
                tab={BookingTab.active}
                state={activeState}
                onUpdate={(patch) => updateTabState(BookingTab.active, patch)}
                onClearAll={() => clearTabFilters(BookingTab.active)}
              />

              {activeQuery.isLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <BookingCardSkeleton key={index} />
                  ))}
                </div>
              ) : (activeQuery.data?.items?.length ?? 0) === 0 ? (
                hasActiveFilters(BookingTab.active, activeState) ? (
                  <div className="text-center py-16 space-y-4">
                    <p className="text-muted-foreground text-lg">
                      No bookings match your filters
                    </p>
                    <Button variant="outline" onClick={() => clearTabFilters(BookingTab.active)}>
                      Clear all
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-16">
                    <p className="text-muted-foreground text-lg mb-4">
                      No active bookings.
                    </p>
                    <Button onClick={() => navigate("/search")}>Find Parking</Button>
                  </div>
                )
              ) : (
                <div
                  className={`space-y-4 transition-opacity ${
                    activeQuery.isPlaceholderData ? "opacity-60 pointer-events-none" : ""
                  }`}
                >
                  {(activeQuery.data?.items ?? []).map((b) => renderBookingCard(b, true))}
                </div>
              )}

              {!activeQuery.isLoading && (activeQuery.data?.items?.length ?? 0) > 0 && (
                <BookingPagination
                  page={activeState.page}
                  totalPages={activeQuery.data?.totalPages ?? 1}
                  onPageChange={(nextPage) => updateTabState(BookingTab.active, { page: nextPage })}
                />
              )}
            </TabsContent>

            <TabsContent value={BookingTab.history}>
              <MyBookingsToolbar
                tab={BookingTab.history}
                state={historyState}
                onUpdate={(patch) => updateTabState(BookingTab.history, patch)}
                onClearAll={() => clearTabFilters(BookingTab.history)}
              />

              {historyQuery.isLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <BookingCardSkeleton key={index} />
                  ))}
                </div>
              ) : (historyQuery.data?.items?.length ?? 0) === 0 ? (
                hasActiveFilters(BookingTab.history, historyState) ? (
                  <div className="text-center py-16 space-y-4">
                    <p className="text-muted-foreground text-lg">
                      No bookings match your filters
                    </p>
                    <Button variant="outline" onClick={() => clearTabFilters(BookingTab.history)}>
                      Clear all
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-16">
                    <p className="text-muted-foreground text-lg">
                      No booking history yet.
                    </p>
                  </div>
                )
              ) : (
                <div
                  className={`space-y-4 transition-opacity ${
                    historyQuery.isPlaceholderData ? "opacity-60 pointer-events-none" : ""
                  }`}
                >
                  {(historyQuery.data?.items ?? []).map((b) => renderBookingCard(b, false))}
                </div>
              )}

              {!historyQuery.isLoading && (historyQuery.data?.items?.length ?? 0) > 0 && (
                <BookingPagination
                  page={historyState.page}
                  totalPages={historyQuery.data?.totalPages ?? 1}
                  onPageChange={(nextPage) => updateTabState(BookingTab.history, { page: nextPage })}
                />
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Reschedule Dialog */}
      <RescheduleBookingDialog
        open={!!reschedulingId && !rescheduleConfirmation}
        rescheduleBooking={rescheduleBooking}
        rescheduleSlot={rescheduleSlot}
        setRescheduleSlot={setRescheduleSlot}
        setRescheduleMinutes={setRescheduleMinutes}
        onClose={handleCloseReschedule}
        prepareRescheduleConfirmation={prepareRescheduleConfirmation}
      />

      {/* Reschedule Confirmation Modal */}
      {rescheduleConfirmation && (
        <RescheduleConfirmationModal
          confirmation={rescheduleConfirmation}
          onGraceToggle={handleGraceToggle}
          onConfirm={handleConfirmReschedule}
          onCancel={() => setRescheduleConfirmation(null)}
          loading={rescheduleLoading}
        />
      )}

      {/* Reduce Confirmation Modal */}
      {reduceConfirmation && (
        <ReduceTimeConfirmationModal
          data={reduceConfirmation}
          onConfirm={handleConfirmReduce}
          onCancel={() => setReduceConfirmation(null)}
        />
      )}

      {/* Cancel Confirmation Dialog */}
      <Dialog
        open={Boolean(cancelBookingId)}
        onOpenChange={(open) => {
          if (!open && !cancelling) {
            setCancelBookingId(null);
          }
        }}
      >
        <DialogContent className="w-[92vw] max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="font-display text-lg">Cancel Booking</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {cancelPreviewLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Checking refund details...</span>
              </div>
            ) : cancelPreviewError ? (
              <div role="alert" className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-sm text-destructive">
                {cancelPreviewError}
              </div>
            ) : cancelPreview && !cancelPreview.canCancel ? (
              <div role="alert" className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 text-sm text-destructive">
                {cancelPreview.message || "This booking cannot be cancelled."}
              </div>
            ) : cancelPreview ? (
              <p className="text-sm text-foreground leading-relaxed">
                {cancelPreview.refundPercent === 0
                  ? "You will not get a refund for this cancellation."
                  : `You paid ${formatRupees(cancelPreview.amountPaid)}. If you cancel now you will get ${cancelPreview.refundPercent}% back (${formatRupees(cancelPreview.refundAmount)}).`}
              </p>
            ) : null}
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={Boolean(cancelling)}
              onClick={() => setCancelBookingId(null)}
            >
              Keep Booking
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={
                cancelPreviewLoading ||
                Boolean(cancelPreviewError) ||
                !cancelPreview?.canCancel ||
                Boolean(cancelling)
              }
              onClick={handleConfirmCancel}
            >
              {cancelling ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Cancelling...
                </>
              ) : (
                "Confirm Cancellation"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MyBookingsPage;
