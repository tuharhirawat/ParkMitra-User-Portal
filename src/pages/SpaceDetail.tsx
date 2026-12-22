import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import SpaceImageCarousel from "@/components/SpaceImageCarousel";
import { Star, MapPin, Shield, Clock, ArrowLeft, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import api, { getErrorMessage } from "@/services/api";
import { toast } from "sonner";
import { format } from "date-fns";
import { useParkingSpaceDetails } from "@/hooks/useParkingSpaces";
import { usePricePreview } from "@/hooks/usePricePreview";
import ApproximateLocationMap from "@/components/ApproximateLocationMap";
import ReviewsList from "@/components/ReviewsList";
import AuthRequiredModal from "@/components/AuthRequiredModal";
import { useAuthGuard } from "@/hooks/useAuthGuard";
import BookingPriceSummary from "@/components/SpaceDetails/BookingPriceSummary";
import BookingDatePicker from "@/components/SpaceDetails/BookingDatePicker";
import VehicleSelector from "@/components/SpaceDetails/VehicleSelector";
import SlotSelector from "@/components/SpaceDetails/SlotSelector";
import ErrorNotice from "@/components/ui/ErrorNotice";
import TimeWarningDialog from "@/components/SpaceDetails/TimeWarningDialog";
import { UserVehicle, ParkingSlot } from "@/types/spaceDetails";
import { useRazorpayScript } from "@/hooks/useRazorpayScript";
import { openRazorpayCheckout } from "@/lib/razorpayCheckout";
import DurationStepper from "@/components/DurationStepper";
import { getBookingTimeRange, calculateEffectiveHours } from "@/lib/spaceDetailHelpers";
import { VehicleType, VEHICLE_TYPE_META } from "@/enums/vehicleTypeEnum";
import NoImagePlaceholder from "@/components/NoImagePlaceholder";
import {
  getCurrentDateTimeInTimezone,
  isTodayInTimezone,
  isPastTime,
  toMinutes,
  formatTimeForDB,
  addMinutesToTime,
} from "@/lib/time";
import {
  MIN_DURATION,
  STEP_DURATION,
  END_OF_DAY_MINUTES,
  LATEST_VALID_START,
  DEFAULT_START_TIME,
  DEFAULT_DURATION,
} from "@/constants/spaceDetailsConstants";

const SpaceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { authOpen, setAuthOpen, requireAuth, redirectPath } = useAuthGuard();
  const { data: space, isLoading } = useParkingSpaceDetails(id);
  useRazorpayScript();

  const [isFullDay, setIsFullDay] = useState(false);
  const [startTime, setStartTime] = useState(DEFAULT_START_TIME);
  const [duration, setDuration] = useState(DEFAULT_DURATION);
  const [booking, setBooking] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType | "">("");
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>("");
  const [selectedSlotId, setSelectedSlotId] = useState<string>("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [bookingClosedToday, setBookingClosedToday] = useState(false);
  const [timeWarningOpen, setTimeWarningOpen] = useState(false);
  const [lastValidTime, setLastValidTime] = useState(DEFAULT_START_TIME);
  const [bookedVehicleIds, setBookedVehicleIds] = useState<string[]>([]);
  const [bookedSlotIds, setBookedSlotIds] = useState<string[]>([]);

  // User's vehicles
  const [userVehicles, setUserVehicles] = useState<UserVehicle[]>([]);
  const [loadingVehicles, setLoadingVehicles] = useState(false);

  // Available slots
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [availableVehicles, setAvailableVehicles] = useState<UserVehicle[]>([]);
  const [availableSlots, setAvailableSlots] = useState<ParkingSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [debouncedStartTime, setDebouncedStartTime] = useState(startTime);
  const [debouncedDuration, setDebouncedDuration] = useState(duration);

  const pricePreviewTimeRange =
    space && selectedDate && !bookingClosedToday
      ? getBookingTimeRange(
          selectedDate,
          isFullDay,
          startTime,
          duration,
          space.timezone,
        )
      : null;

  const {
    preview: pricePreview,
    isLoading: pricePreviewLoading,
    hasError: pricePreviewError,
  } = usePricePreview({
    spaceId: space?.id,
    date: selectedDate ? format(selectedDate, "yyyy-MM-dd") : null,
    startTime: pricePreviewTimeRange
      ? formatTimeForDB(pricePreviewTimeRange.startTime)
      : null,
    endTime: pricePreviewTimeRange
      ? formatTimeForDB(pricePreviewTimeRange.endTime)
      : null,
    isFullDay,
    enabled: Boolean(
      space?.id &&
        selectedDate &&
        !bookingClosedToday &&
        (isFullDay ||
          !isTodayInTimezone(selectedDate, space.timezone) ||
          !isPastTime(selectedDate, startTime, space.timezone)),
    ),
  });

  const filteredVehicleSlots = slots.filter(s => s.vehicle_type === selectedVehicle);

  // Fetch user vehicles
  useEffect(() => {
    if (!user) return;
    setLoadingVehicles(true);
    api.get("/Vehicle/GetMyVehicles")
      .then((response) => {
        setUserVehicles(
          (response.data || []).map((v: any) => ({
            id: v.id,
            vehicle_type: v.vehicleType as VehicleType,
            brand_model: v.brandModel,
            registration_number: v.registrationNumber,
          }))
        );
        setLoadingVehicles(false);
      })
      .catch(() => setLoadingVehicles(false));
  }, [user]);

  // Fetch slots only for logged-in users
  useEffect(() => {
    if (!user || !space?.id) {
      setSlots([]);
      setAvailableSlots([]);
      setLoadingSlots(false);
      return;
    }

    setLoadingSlots(true);

    api.get(`/ParkingSpace/${space.id}/AvailableSlots`)
      .then((response) => {
        setSlots(
          (response.data || []).map((s: any) => ({
            id: s.id,
            label: s.label,
            vehicle_type: s.vehicleType as VehicleType,
            is_active: s.isActive,
          }))
        );
      })
      .catch(() => {
        setSlots([]);
        setAvailableSlots([]);
      })
      .finally(() => {
        setLoadingSlots(false);
      });
  }, [user, space?.id]);

  useEffect(() => {
    if (!selectedDate) {
      setBookingClosedToday(false);
      return;
    }
    if (!isTodayInTimezone(selectedDate, space.timezone)) {
      setBookingClosedToday(false);
      if (toMinutes(startTime) > LATEST_VALID_START) {
        setStartTime(DEFAULT_START_TIME);
        setSelectedSlotId("");
      }
      return;
    }
    const now = getCurrentDateTimeInTimezone(space.timezone).time;
    if (toMinutes(now) > LATEST_VALID_START) {
      setBookingClosedToday(true);
      setSelectedSlotId("");
      return;
    }
    setBookingClosedToday(false);
    if (isPastTime(selectedDate, startTime, space.timezone)) {
      setStartTime(now);
      setSelectedSlotId("");
    }
  }, [selectedDate, startTime]);

  useEffect(() => {
    if (toMinutes(startTime) <= LATEST_VALID_START) {
      setLastValidTime(startTime);
    }
  }, [startTime]);

  useEffect(() => {
    if (!user || !space?.id || !selectedDate) {
      setBookedVehicleIds([]);
      setBookedSlotIds([]);
      return;
    }

    if (!isFullDay && isTodayInTimezone(selectedDate, space.timezone) && isPastTime(selectedDate, startTime, space.timezone)) {
      return;
    }

    const { startTime: actualStartTime, endTime: actualEndTime } = getBookingTimeRange(
      selectedDate, isFullDay, startTime, duration, space.timezone
    );

    api.get("/Booking/GetSpaceBookingAvailability", {
      params: {
        spaceId: space.id,
        date: format(selectedDate, "yyyy-MM-dd"),
        startTime: formatTimeForDB(actualStartTime),
        endTime: formatTimeForDB(actualEndTime),
      },
    })
      .then((response) => {
        setBookedVehicleIds(response.data.bookedVehicleIds || []);
        setBookedSlotIds(response.data.bookedSlotIds || []);
      })
      .catch(() => {
        setBookedVehicleIds([]);
        setBookedSlotIds([]);
      });
  }, [user, space?.id, selectedDate, debouncedStartTime, debouncedDuration, isFullDay]);

  useEffect(() => {
    setAvailableVehicles(
      userVehicles
        .filter(v => space?.vehicleTypes.includes(v.vehicle_type as VehicleType))
        .map(v => ({
          ...v,
          isBooked: bookedVehicleIds.includes(v.id)
        }))
    );
  }, [userVehicles, bookedVehicleIds, space?.vehicleTypes]);

  useEffect(() => {
    setAvailableSlots(filteredVehicleSlots.filter(s => !bookedSlotIds.includes(s.id)));
  }, [slots, selectedVehicle, bookedSlotIds]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedStartTime(startTime);
      setDebouncedDuration(duration);
    }, 500);

    return () => clearTimeout(timer);
  }, [startTime, duration]);

  const canIncrease = toMinutes(startTime) + duration + STEP_DURATION <= END_OF_DAY_MINUTES;
  const canDecrease = duration > MIN_DURATION;

  const getSafeStartTime = (date?: Date) => {
    if (!date || !isTodayInTimezone(date, space.timezone)) return DEFAULT_START_TIME;
    const now = getCurrentDateTimeInTimezone(space.timezone).time;
    return toMinutes(now) > LATEST_VALID_START ? DEFAULT_START_TIME : now;
  };

  const updateDuration = (minutes: number) => {
    setDuration(minutes);
    setSelectedSlotId("");
  };

  const validateBooking = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!selectedDate) newErrors.date = "Please select a date";
    if (!selectedVehicleId) newErrors.vehicle = "Please select a vehicle";
    if (!isFullDay && selectedDate) {
      if (isPastTime(selectedDate, startTime, space.timezone)) {
        newErrors.startTime = "Start time cannot be in the past";
      }
    }
    if (!isFullDay) {
      if (!startTime) newErrors.startTime = "Start time is required";
      if (toMinutes(startTime) + duration > END_OF_DAY_MINUTES) {
        newErrors.duration = "Booking must end by 23:59. Choose an earlier start or shorter duration.";
      }
    }

    // Slot selection required if slots exist
    if (filteredVehicleSlots.length > 0 && !selectedSlotId) {
      newErrors.slot = "Please select a parking slot";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleBookNow = async () => {
    if (!user) {
      requireAuth(() => { });
      return;
    }
    if (!space) return;
    if (userVehicles.length === 0) {
      toast.info("Please add a vehicle first");
      navigate("/vehicles");
      return;
    }
    if (!validateBooking()) return;
    if (!pricePreview || pricePreviewLoading || pricePreviewError) {
      toast.error("Price is currently unavailable");
      return;
    }
    if (!isFullDay && selectedDate && isPastTime(selectedDate, startTime, space.timezone)) {
      toast.error("Selected time is no longer valid");
      setBooking(false);
      return;
    }

    setBooking(true);
    let bookingId: string | null = null;

    try {
      const { startTime: actualStartTime, endTime: actualEndTime } = getBookingTimeRange(
        selectedDate, isFullDay, startTime, duration, space.timezone
      );

      const createResponse = await api.post("/Booking/CreateBooking", {
        spaceId: space.id!,
        bookingDate: format(selectedDate!, "yyyy-MM-dd"),
        startTime: formatTimeForDB(actualStartTime),
        endTime: formatTimeForDB(actualEndTime),
        isFullDay,
        vehicleId: selectedVehicleId,
        vehicleType: selectedVehicle,
        slotId: selectedSlotId || null,
      });

      if (!createResponse.data.success) {
        toast.error(createResponse.data.message || "Something went wrong. Please try again.");
        setBooking(false);
        return;
      }

      bookingId = createResponse.data.bookingId;
      const paymentId = createResponse.data.paymentId;

      const orderResponse = await api.post("/Payment/CreatePaymentOrder", { paymentId });
      if (!orderResponse.data.success) {
        throw new Error(orderResponse.data.message || "Failed to create payment order");
      }

      const { orderId, keyId, amountInPaise } = orderResponse.data;
      const currentBookingId = bookingId;

      openRazorpayCheckout({
        order: { orderId, keyId, amountInPaise },
        description: `Parking: ${space.title}`,
        email: user.email,
        onSuccess: async (response) => {
          try {
            const verifyResponse = await api.post("/Payment/VerifyPayment", {
              bookingId: currentBookingId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });

            if (!verifyResponse.data.success) {
              toast.error(verifyResponse.data.message || "Something went wrong. Please try again.");
              return;
            }

            toast.success("Booking confirmed! 🎉");
            navigate("/my-bookings");
          } catch (err: unknown) {
            toast.error(getErrorMessage(err));
          }
          setBooking(false);
        },
        onFailure: async () => {
          await api.post("/Payment/MarkPaymentFailed", { bookingId: currentBookingId });
          toast.error("Payment failed. Please try again.");
          setBooking(false);
        },
        onDismiss: async () => {
          await api.post("/Payment/MarkPaymentAbandoned", { bookingId: currentBookingId });
          setBooking(false);
        },
      });
    } catch (err: unknown) {
      if (bookingId) {
        await api.post("/Payment/MarkPaymentAbandoned", { bookingId }).catch(() => { });
      }
      toast.error(getErrorMessage(err));
      setBooking(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-background" role="status" aria-label="Loading parking space">
        <Loader2 className="w-7 h-7 animate-spin motion-reduce:animate-none text-primary" aria-hidden="true" />
      </div>
    );
  }

  if (!space) {
    return (
      <div className="bg-background">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-20 text-center">
          <p className="text-muted-foreground text-lg">Space not found.</p>
          <Button className="mt-4 min-h-[44px]" onClick={() => navigate("/search")}>
            Back to Search
          </Button>
        </div>
      </div>
    );
  }

  const effectiveHours = calculateEffectiveHours(selectedDate, isFullDay, duration, space.timezone);

  const hasSlotsForVehicle = slots.some(s => s.vehicle_type === selectedVehicle);
  const isSlotUnavailable = selectedVehicle && (!hasSlotsForVehicle || availableSlots.length === 0);
  const selectedVehicleBooked = availableVehicles.find(v => v.id === selectedVehicleId)?.isBooked ?? false;

  const isBookingDisabled =
    !space.available ||
    bookingClosedToday ||
    booking ||
    !selectedDate ||
    !selectedVehicleId ||
    selectedVehicleBooked ||
    isSlotUnavailable ||
    pricePreviewLoading ||
    pricePreviewError ||
    !pricePreview ||
    (filteredVehicleSlots.length > 0 && !selectedSlotId);

  return (
    <div className="bg-background">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-10">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 min-h-[40px] -ml-1 px-1 mb-4 rounded-control text-sm font-medium text-muted-foreground hover:text-foreground transition-colors [transition-duration:140ms] ease-oxford focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          Back
        </button>

        {/* Title, approximate location privacy line & rating above 62/38 split */}
        <header className="mb-6 min-w-0">
          <h1 className="font-display text-[26px] sm:text-[30px] font-semibold tracking-tight text-foreground leading-[1.2] mb-2 break-words">
            {space.title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              Approximate location in {space.city}
            </span>
            <span aria-hidden="true" className="text-border">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="w-4 h-4 text-brass-readable fill-brass-decorative shrink-0" aria-hidden="true" />
              <span className="font-semibold text-foreground">{space.rating}</span>
              <span>({space.reviewCount} reviews)</span>
            </span>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(340px,380px)] gap-6 items-start">
          {/* Primary details column */}
          <div className="space-y-6 min-w-0">
            {/* Space Photos */}
            {space.imageUrls.length > 0 ? (
              <SpaceImageCarousel
                title={space.title}
                images={space.imageUrls}
                image={space.imageUrls[0]}
              />
            ) : (
              <div className="w-full aspect-[16/10] rounded-card overflow-hidden border border-border">
                <NoImagePlaceholder />
              </div>
            )}

            {/* Features & Supported Vehicles */}
            <section className="bg-card border border-border rounded-card p-5 sm:p-6 space-y-5">
              <div className="space-y-3">
                <h2 className="font-display font-semibold text-foreground text-base sm:text-lg">
                  Features & Amenities
                </h2>
                <div className="flex flex-wrap gap-2">
                  {space.features.map((f: string) => (
                    <Badge
                      key={f}
                      variant="secondary"
                      className="gap-1.5 text-[13px] font-medium py-1.5 px-3"
                    >
                      <Shield className="w-3.5 h-3.5 text-primary shrink-0" aria-hidden="true" />
                      {f}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="border-t border-border pt-5 space-y-3">
                <h2 className="font-display font-semibold text-foreground text-base sm:text-lg">
                  Supported Vehicles
                </h2>
                <div className="flex flex-wrap gap-2">
                  {space.vehicleTypes.map((v: string) => {
                    const vehicleType = v.toLowerCase() as VehicleType;
                    const meta = VEHICLE_TYPE_META[vehicleType];

                    if (!meta) return null;

                    const Icon = meta.icon;

                    return (
                      <Badge
                        key={v}
                        variant="outline"
                        className="gap-1.5 text-[13px] font-medium py-1.5 px-3 bg-background/50"
                      >
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        {meta.label}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Approximate Location Map */}
            {space.lat != null && space.lng != null && (
              <section className="bg-card border border-border rounded-card p-5 sm:p-6 space-y-3">
                <h2 className="font-display font-semibold text-foreground text-base sm:text-lg">
                  Approximate Location
                </h2>
                <ApproximateLocationMap lat={space.lat} lng={space.lng} />
              </section>
            )}

            {/* Recent Reviews */}
            <section className="bg-card border border-border rounded-card p-5 sm:p-6 space-y-4">
              <h2 className="font-display font-semibold text-foreground text-base sm:text-lg">
                Recent Reviews
              </h2>
              <ReviewsList spaceId={space.id || space.id} />
            </section>
          </div>

          {/* Booking sidebar */}
          <aside className="min-w-0">
            <div className="bg-card border border-border rounded-card p-5 space-y-4">
              <div className="pb-4 border-b border-border flex items-baseline justify-between gap-2 flex-wrap">
                <div className="flex items-baseline gap-1 tabular-nums">
                  <span className="text-[26px] sm:text-[28px] font-semibold tracking-tight text-foreground leading-none">
                    ₹{space.pricePerHour}
                  </span>
                  <span className="text-sm text-muted-foreground">/hr</span>
                </div>
                {space.pricePerDay > 0 && (
                  <span className="text-sm text-muted-foreground tabular-nums">
                    or ₹{space.pricePerDay}/day
                  </span>
                )}
              </div>

              {/* Date picker */}
              <BookingDatePicker
                selectedDate={selectedDate}
                setSelectedDate={setSelectedDate}
                setSelectedSlotId={setSelectedSlotId}
                errors={errors}
                setErrors={setErrors}
                timezone={space.timezone}
              />

              {/* Vehicle selector */}
              <VehicleSelector
                loadingVehicles={loadingVehicles}
                availableVehicles={availableVehicles}
                selectedVehicleId={selectedVehicleId}
                setSelectedVehicleId={setSelectedVehicleId}
                setSelectedVehicle={setSelectedVehicle}
                setSelectedSlotId={setSelectedSlotId}
                errors={errors}
                setErrors={setErrors}
                requireAuth={requireAuth}
              />

              {/* Full day toggle */}
              <div className="flex items-center justify-between gap-3 py-1">
                <div className="min-w-0">
                  <label
                    htmlFor="full-day-booking"
                    className="text-[13px] font-medium text-foreground block cursor-pointer"
                  >
                    Full Day Booking
                  </label>
                  {space.pricePerDay > 0 && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      ₹{space.pricePerDay}/day
                    </span>
                  )}
                </div>
                <Switch
                  id="full-day-booking"
                  checked={isFullDay}
                  onCheckedChange={(v) => {
                    setIsFullDay(v);
                    setSelectedSlotId("");
                    if (!v) {
                      setStartTime(getSafeStartTime(selectedDate));
                    }
                    setErrors(prev => ({ ...prev, startTime: "", duration: "" }));
                  }}
                />
              </div>

              {/* Time range */}
              {!isFullDay && !bookingClosedToday && (
                <div className="space-y-3 pt-1">
                  <div>
                    <label
                      htmlFor="booking-start-time"
                      className="text-[13px] font-medium text-foreground block mb-1.5"
                    >
                      Start Time
                    </label>
                    <Input
                      id="booking-start-time"
                      type="time"
                      className="min-h-[44px] h-11 bg-card border-input tabular-nums"
                      value={startTime}
                      min={isTodayInTimezone(selectedDate, space.timezone) ? getCurrentDateTimeInTimezone(space.timezone).time : "00:00"}
                      max={addMinutesToTime("00:00", LATEST_VALID_START)}
                      onChange={(e) => {
                        const value = e.target.value;

                        if (selectedDate && isTodayInTimezone(selectedDate, space.timezone) && isPastTime(selectedDate, value, space.timezone)) {
                          toast.error("Cannot select past time");
                          return;
                        }

                        if (toMinutes(value) > LATEST_VALID_START) {
                          setTimeWarningOpen(true);
                          return;
                        }

                        setStartTime(value);
                        setSelectedSlotId("");

                        if (toMinutes(value) + duration > END_OF_DAY_MINUTES) {
                          setDuration(MIN_DURATION);
                        }
                      }}
                    />
                  </div>

                  <div>
                    <label className="text-[13px] font-medium text-foreground block mb-1.5">
                      Duration
                    </label>
                    <DurationStepper
                      minutes={duration}
                      canDecrease={canDecrease}
                      canIncrease={canIncrease}
                      onDecrease={() => updateDuration(duration - STEP_DURATION)}
                      onIncrease={() => updateDuration(duration + STEP_DURATION)}
                      subtext={`${startTime} → ${addMinutesToTime(startTime, duration, END_OF_DAY_MINUTES)}`}
                    />
                    {errors.duration && (
                      <p role="alert" className="text-xs text-danger mt-1.5">
                        {errors.duration}
                      </p>
                    )}
                  </div>

                  {selectedDate && !bookingClosedToday && effectiveHours > 0 && (
                    <p className="text-xs text-muted-foreground tabular-nums">
                      Duration:{" "}
                      {(() => {
                        const h = Math.floor(duration / 60);
                        const m = duration % 60;
                        if (h > 0 && m > 0) return `${h} hr${h > 1 ? "s" : ""} ${m} min${m > 1 ? "s" : ""}`;
                        if (h > 0) return `${h} hr${h > 1 ? "s" : ""}`;
                        return `${m} min${m !== 1 ? "s" : ""}`;
                      })()}
                    </p>
                  )}
                </div>
              )}

              {bookingClosedToday && (
                <ErrorNotice message="Booking is closed for today. Please select a future date." />
              )}

              {/* Slot selector */}
              <SlotSelector
                selectedVehicle={selectedVehicle}
                filteredVehicleSlots={filteredVehicleSlots}
                availableSlots={availableSlots}
                loadingSlots={loadingSlots}
                selectedSlotId={selectedSlotId}
                setSelectedSlotId={setSelectedSlotId}
                errors={errors}
                setErrors={setErrors}
              />

              <BookingPriceSummary
                hasDate={Boolean(selectedDate && !bookingClosedToday)}
                isFullDay={isFullDay}
                preview={pricePreview}
                isLoading={pricePreviewLoading}
                hasError={pricePreviewError}
              />

              <Button
                type="button"
                className="w-full min-h-[44px] h-11 gap-2 tabular-nums"
                size="lg"
                disabled={isBookingDisabled}
                onClick={handleBookNow}
              >
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                {selectedVehicleBooked
                  ? "Vehicle Already Booked"
                  : !space.available || isSlotUnavailable
                    ? "Unavailable"
                    : booking
                      ? "Processing..."
                      : pricePreviewError
                        ? "Price unavailable"
                        : pricePreviewLoading
                          ? "Calculating price..."
                          : pricePreview
                            ? `Pay & Book Now (₹${Number(pricePreview.totalPayable).toLocaleString("en-IN", { maximumFractionDigits: 2 })})`
                            : "Pay & Book Now"
                }
              </Button>
            </div>
          </aside>
        </div>

        <TimeWarningDialog
          open={timeWarningOpen}
          setTimeWarningOpen={setTimeWarningOpen}
          lastValidTime={lastValidTime}
          setStartTime={setStartTime}
        />

        <AuthRequiredModal
          open={authOpen}
          onOpenChange={setAuthOpen}
          redirectPath={redirectPath}
          title="Sign in to continue"
          description="Please sign in to add vehicles and complete your booking"
        />
      </div>
    </div>
  );
};

export default SpaceDetail;
