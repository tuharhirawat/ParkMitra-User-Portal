import { useEffect, useState } from "react";
import {
  ArrowLeft,
  MapPin,
  Star,
  IndianRupee,
  CalendarClock,
  ParkingCircle,
  ShieldAlert,
  Info,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import api from "@/services/api";
import { Space, ParkingSlot } from "@/types/host";
import EditSpaceDialog from "@/components/host/EditSpaceDialog";
import SlotManagementDialog from "@/components/host/SlotManagementDialog";
import HostSpaceOverviewReviewsTab from "@/components/host/tabs/HostSpaceOverviewReviewsTab";
import HostSpaceOverviewImagesTab from "@/components/host/tabs/HostSpaceOverviewImagesTab";
import HostSpaceOverviewEarningsTab from "@/components/host/tabs/HostSpaceOverviewEarningsTab";
import HostSpaceOverviewAnalyticsTab from "@/components/host/tabs/HostSpaceOverviewAnalyticsTab";
import HostSpaceOverviewBookingsTab from "@/components/host/tabs/HostSpaceOverviewBookingsTab";
import HostSpaceOverviewTab from "@/components/host/tabs/HostSpaceOverviewTab";
import HostPayoutsTab from "@/components/host/payouts/PayoutsTab";
import { useHostPayoutSummary } from "@/hooks/useHostPayout";
import { VehicleType } from "@/enums/vehicleTypeEnum";

interface SpaceOverviewProps {
  space: Space;
  onBack: () => void;
  onChanged: () => void;
  onOpenPayoutAccountForm?: () => void;
}

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "bookings", label: "Bookings" },
  { id: "images", label: "Images" },
  { id: "earnings", label: "Earnings" },
  { id: "payouts", label: "Payouts" },
  { id: "analytics", label: "Analytics" },
  { id: "reviews", label: "Reviews" },
] as const;

const HostDashboardSpaceOverview = ({
  space,
  onBack,
  onChanged,
  onOpenPayoutAccountForm,
}: SpaceOverviewProps) => {
  const [activeSection, setActiveSection] = useState<string>("overview");
  const [managingSlotsOpen, setManagingSlotsOpen] = useState(false);
  const [editingSpace, setEditingSpace] = useState<Space | null>(null);
  const [available, setAvailable] = useState(space.available);
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [adminDisabledMessage, setAdminDisabledMessage] = useState<string | null>(null);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const payoutSummaryQuery = useHostPayoutSummary(true);
  const supportEmail = payoutSummaryQuery.data?.supportEmail ?? null;

  useEffect(() => {
    setAvailable(space.available);
  }, [space.available]);

  useEffect(() => {
    let cancelled = false;

    api.get(`/ParkingSpace/host/${space.id}/slots`)
      .then(({ data }) => {
        if (!cancelled) setSlots(data);
      })
      .catch(() => {
        if (!cancelled) setSlots([]);
      });

    return () => {
      cancelled = true;
    };
  }, [space.id]);

  // Fixed: compare normalized vehicle types instead of exact-casing strings,
  // so real slots no longer show up as "0 car · 0 bike".
  const carSlots = slots.filter(
    (s) => s.isActive && s.vehicleType.toLowerCase() === VehicleType.Car
  );

  const bikeSlots = slots.filter(
    (s) => s.isActive && s.vehicleType.toLowerCase() === VehicleType.Bike
  );

  const handleToggleAvailability = async (value: boolean) => {
    if (togglingAvailability) return;
    setTogglingAvailability(true);
    setAvailable(value);

    try {
      const response = await api.patch(`/Host/availability/update/space/${space.id}`, {
        available: value,
      });
      if (
        response?.data?.success === false &&
        (response.data?.errorCode === "DISABLED_BY_ADMIN" ||
          response.data?.error === "DISABLED_BY_ADMIN")
      ) {
        setAvailable(false);
        setAdminDisabledMessage(
          typeof response.data?.message === "string" && response.data.message.trim()
            ? response.data.message.trim()
            : "This space has been disabled by an administrator.",
        );
        return;
      }

      toast.success(value ? "Space enabled" : "Space disabled");
      onChanged();
    } catch (error: unknown) {
      const data = (error as { response?: { data?: { errorCode?: string; error?: string; message?: string } } })?.response?.data;
      const code = data?.errorCode || data?.error;
      const message = data?.message || "Failed to update availability";
      if (code === "DISABLED_BY_ADMIN") {
        setAvailable(false);
        setAdminDisabledMessage(message);
      } else {
        setAvailable(!value);
        toast.error(message);
      }
    } finally {
      setTogglingAvailability(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          My Spaces
        </button>
        <span className="text-muted-foreground">/</span>
        <span className="font-medium text-foreground truncate">{space.title}</span>
      </div>

      {/* Space header */}
      <div className="bg-card rounded-2xl p-6 card-shadow flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-xl font-bold text-foreground">{space.title}</h2>
          </div>
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" />
            {space.address}, {space.city}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{available ? "Enabled" : "Disabled"}</span>
          <Switch
            checked={available}
            onCheckedChange={handleToggleAvailability}
            disabled={togglingAvailability}
            aria-label="Toggle space availability"
          />
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<IndianRupee className="w-4 h-4" />}
          label="Potential earnings"
          value={`₹${Number(space.earnings).toLocaleString("en-IN")}`}
          tooltip="Your potential share after ParkMitra's commission. Cancelled bookings are not included. This is the amount that goes into your payouts."
        />
        <StatCard icon={<CalendarClock className="w-4 h-4" />} label="Bookings" value={String(space.totalBookings)} />
        <StatCard icon={<ParkingCircle className="w-4 h-4" />} label="Active now" value={String(space.activeNow)} />
        <StatCard
          icon={<Star className="w-4 h-4 text-amber-500 fill-amber-500" />}
          label="Rating"
          value={space.reviewCount > 0 ? `${Number(space.rating).toFixed(1)} (${space.reviewCount})` : "—"}
        />
      </div>

      {/* Secondary navigation */}
      <Tabs value={activeSection} onValueChange={setActiveSection}>
        <TabsList className="w-full justify-start overflow-x-auto flex-nowrap h-auto p-1">
          {SECTIONS.map((s) => (
            <TabsTrigger key={s.id} value={s.id} className="whitespace-nowrap min-h-[40px]">
              {s.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview" className="pt-4 space-y-4">
          <HostSpaceOverviewTab
            space={space}
            carSlots={carSlots}
            bikeSlots={bikeSlots}
            onEdit={() => setEditingSpace(space)}
            onEditSlots={() => setManagingSlotsOpen(true)}
          />
        </TabsContent>

        {/* Bookings */}
        <TabsContent value="bookings" className="pt-4">
          <HostSpaceOverviewBookingsTab
            spaceId={space.id}
          />
        </TabsContent>

        {/* Images */}
        <TabsContent value="images" className="pt-4">
          <HostSpaceOverviewImagesTab
            space={space}
            onChanged={onChanged}
          />
        </TabsContent>

        {/* Earnings */}
        <TabsContent value="earnings" className="pt-4 space-y-4">
          <HostSpaceOverviewEarningsTab
            spaceId={space.id}
          />
        </TabsContent>

        {/* Payouts */}
        <TabsContent value="payouts" className="pt-4 space-y-4">
          <HostPayoutsTab
            onOpenAccountForm={onOpenPayoutAccountForm ?? (() => {})}
          />
        </TabsContent>

        {/* Analytics */}
        <TabsContent value="analytics" className="pt-4 space-y-4">
          <HostSpaceOverviewAnalyticsTab
            spaceId={space.id}
          />
        </TabsContent>

        {/* Reviews */}
        <TabsContent value="reviews" className="pt-4">
          <HostSpaceOverviewReviewsTab
            spaceId={space.id}
          />
        </TabsContent>
      </Tabs>

      <SlotManagementDialog
        open={managingSlotsOpen}
        spaceId={space.id}
        spaceTitle={space.title}
        slots={slots}
        onClose={() => setManagingSlotsOpen(false)}
        onChanged={onChanged}
      />

      <EditSpaceDialog
        space={editingSpace}
        onClose={() => setEditingSpace(null)}
        onSaved={() => {
          setEditingSpace(null);
          onChanged();
        }} />

      <Dialog
        open={Boolean(adminDisabledMessage)}
        onOpenChange={(open) => {
          if (!open) setAdminDisabledMessage(null);
        }}
      >
        <DialogContent className="w-[calc(100%-1rem)] max-w-md rounded-2xl p-4 sm:p-6">
          <DialogHeader className="space-y-2 text-left">
            <DialogTitle className="font-display text-lg flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-destructive shrink-0" aria-hidden="true" />
              Space disabled by admin
            </DialogTitle>
            <DialogDescription className="text-sm text-foreground pt-1">
              {adminDisabledMessage}
            </DialogDescription>
          </DialogHeader>

          {supportEmail && (
            <p className="text-sm text-muted-foreground">
              Need help? Contact support at{" "}
              <a
                href={`mailto:${supportEmail}`}
                className="font-medium text-primary underline underline-offset-4 hover:text-primary/80 break-all"
              >
                {supportEmail}
              </a>
              .
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              onClick={() => setAdminDisabledMessage(null)}
              className="w-full sm:w-auto min-h-[44px]"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const StatCard = ({
  icon,
  label,
  value,
  tooltip,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tooltip?: string;
}) => (
  <div className="bg-card rounded-2xl p-4 card-shadow space-y-1">
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
      {icon}
      <span>{label}</span>
      {tooltip && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={`About ${label.toLowerCase()}`}
              className="text-muted-foreground hover:text-foreground inline-flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs text-xs leading-relaxed">
            {tooltip}
          </TooltipContent>
        </Tooltip>
      )}
    </span>
    <p className="text-lg font-bold text-foreground">{value}</p>
  </div>
);

export default HostDashboardSpaceOverview;