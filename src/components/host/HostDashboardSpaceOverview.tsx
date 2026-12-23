import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  MapPin,
  Star,
  IndianRupee,
  CalendarClock,
  ParkingCircle,
  Info,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import api, { getErrorMessage } from "@/services/api";
import { Space, ParkingSlot } from "@/types/host";
import EditSpaceDialog from "@/components/host/EditSpaceDialog";
import SlotManagementDialog from "@/components/host/SlotManagementDialog";
import HostSpaceOverviewReviewsTab from "@/components/host/tabs/HostSpaceOverviewReviewsTab";
import HostSpaceOverviewImagesTab from "@/components/host/tabs/HostSpaceOverviewImagesTab";
import HostSpaceOverviewEarningsTab from "@/components/host/tabs/HostSpaceOverviewEarningsTab";
import HostSpaceOverviewAnalyticsTab from "@/components/host/tabs/HostSpaceOverviewAnalyticsTab";
import HostSpaceOverviewBookingsTab from "@/components/host/tabs/HostSpaceOverviewBookingsTab";
import HostSpaceOverviewTab from "@/components/host/tabs/HostSpaceOverviewTab";
import { VehicleType } from "@/enums/vehicleTypeEnum";
import { cn } from "@/lib/utils";

interface SpaceOverviewProps {
  space: Space;
  onBack: () => void;
  onChanged: () => void;
  initialSection?: string;
}

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "bookings", label: "Bookings" },
  { id: "images", label: "Images" },
  { id: "earnings", label: "Earnings" },
  { id: "analytics", label: "Analytics" },
  { id: "reviews", label: "Reviews" },
] as const;

type SpaceSection = (typeof SECTIONS)[number]["id"];

const resolveSpaceSection = (section?: string | null): SpaceSection =>
  SECTIONS.some((s) => s.id === section) ? (section as SpaceSection) : "overview";

const HostDashboardSpaceOverview = ({
  space,
  onBack,
  onChanged,
  initialSection,
}: SpaceOverviewProps) => {
  const prefersReducedMotion = useReducedMotion();
  const [activeSection, setActiveSection] = useState<SpaceSection>(() =>
    resolveSpaceSection(initialSection)
  );
  const [managingSlotsOpen, setManagingSlotsOpen] = useState(false);
  const [editingSpace, setEditingSpace] = useState<Space | null>(null);
  const [available, setAvailable] = useState(space.available);
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [slotsStale, setSlotsStale] = useState(false);
  const [refreshingSlots, setRefreshingSlots] = useState(false);
  const slotsRequestSeqRef = useRef(0);
  const activeSpaceIdRef = useRef(space.id);
  const editDetailsButtonRef = useRef<HTMLButtonElement>(null);
  const editSlotsButtonRef = useRef<HTMLButtonElement>(null);

  activeSpaceIdRef.current = space.id;

  useEffect(() => {
    setAvailable(space.available);
  }, [space.available]);

  useEffect(() => {
    if (initialSection !== undefined) {
      setActiveSection(resolveSpaceSection(initialSection));
    }
  }, [initialSection]);

  const fetchSlots = useCallback(async (options?: { preserveOnError?: boolean }): Promise<boolean> => {
    const requestSpaceId = space.id;
    const requestSeq = ++slotsRequestSeqRef.current;
    const preserveOnError = options?.preserveOnError ?? false;
    setRefreshingSlots(true);

    try {
      const { data } = await api.get(`/ParkingSpace/host/${requestSpaceId}/slots`);
      if (
        slotsRequestSeqRef.current === requestSeq &&
        activeSpaceIdRef.current === requestSpaceId
      ) {
        setSlots(data);
        setSlotsStale(false);
      }
      return true;
    } catch {
      if (
        slotsRequestSeqRef.current === requestSeq &&
        activeSpaceIdRef.current === requestSpaceId
      ) {
        if (preserveOnError) {
          setSlotsStale(true);
        } else {
          setSlots([]);
          setSlotsStale(false);
        }
      }
      return false;
    } finally {
      if (
        slotsRequestSeqRef.current === requestSeq &&
        activeSpaceIdRef.current === requestSpaceId
      ) {
        setRefreshingSlots(false);
      }
    }
  }, [space.id]);

  useEffect(() => {
    setSlots([]);
    setSlotsStale(false);
    void fetchSlots({ preserveOnError: false });

    return () => {
      slotsRequestSeqRef.current += 1;
    };
  }, [space.id, fetchSlots]);

  const handleSlotsChanged = useCallback(async (): Promise<boolean> => {
    const refreshed = await fetchSlots({ preserveOnError: true });
    onChanged();
    return refreshed;
  }, [fetchSlots, onChanged]);

  const handleRefreshSlots = useCallback((): Promise<boolean> => {
    return fetchSlots({ preserveOnError: true });
  }, [fetchSlots]);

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
      if (response?.data?.success === false) {
        setAvailable(!value);
        toast.error(response.data?.message || "Something went wrong. Please try again.");
        onChanged();
        return;
      }

      toast.success(value ? "Space enabled" : "Space disabled");
      onChanged();
    } catch (error: unknown) {
      setAvailable(!value);
      toast.error(getErrorMessage(error));
      onChanged();
    } finally {
      setTogglingAvailability(false);
    }
  };

  const sectionUnderlineTransition = prefersReducedMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 400, damping: 35, mass: 0.7 };

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-1 -ml-1 rounded-control text-muted-foreground hover:text-foreground transition-colors [transition-duration:150ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          My Spaces
        </button>
        <span className="text-muted-foreground" aria-hidden="true">/</span>
        <span className="font-medium text-foreground truncate">{space.title}</span>
      </nav>

      {/* Space header */}
      <div className="bg-card border border-border rounded-card p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-xl sm:text-[22px] font-semibold text-foreground leading-snug break-words">
              {space.title}
            </h2>
          </div>
          <p className="text-sm text-muted-foreground flex items-start gap-1.5 min-w-0">
            <MapPin className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="break-words">{space.address}, {space.city}</span>
          </p>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-border/70">
          <span className="text-sm font-medium text-foreground">{available ? "Enabled" : "Disabled"}</span>
          <Switch
            checked={available}
            onCheckedChange={handleToggleAvailability}
            disabled={togglingAvailability}
            aria-label="Toggle space availability"
          />
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          icon={<IndianRupee className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />}
          label="Potential earnings"
          value={`₹${Number(space.earnings).toLocaleString("en-IN")}`}
          tooltip="Your potential share after ParkMitra's commission. Cancelled bookings are not included. This is the amount that goes into your payouts."
        />
        <StatCard
          icon={<CalendarClock className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />}
          label="Bookings"
          value={String(space.totalBookings)}
        />
        <StatCard
          icon={<ParkingCircle className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />}
          label="Active now"
          value={String(space.activeNow)}
        />
        <StatCard
          icon={<Star className="w-4 h-4 text-brass-readable fill-brass-decorative shrink-0" aria-hidden="true" />}
          label="Rating"
          value={space.reviewCount > 0 ? `${Number(space.rating).toFixed(1)} (${space.reviewCount})` : "—"}
        />
      </div>

      {/* Secondary navigation */}
      <Tabs
        value={activeSection}
        onValueChange={(value) => setActiveSection(resolveSpaceSection(value))}
      >
        <TabsList className="w-full justify-start overflow-x-auto overflow-y-hidden flex-nowrap h-auto p-0 bg-transparent rounded-none border-b border-border gap-0.5">
          {SECTIONS.map((s) => {
            const isSelected = activeSection === s.id;
            return (
              <TabsTrigger
                key={s.id}
                value={s.id}
                className={cn(
                  "relative whitespace-nowrap shrink-0 min-h-[44px] px-3.5 py-2.5 rounded-none bg-transparent text-sm font-medium transition-colors [transition-duration:200ms] ease-oxford",
                  "data-[state=active]:bg-transparent data-[state=active]:shadow-none focus-visible:ring-inset",
                  "text-muted-foreground hover:text-foreground data-[state=active]:text-primary data-[state=active]:font-semibold",
                )}
              >
                <span>{s.label}</span>
                {isSelected && (
                  <motion.span
                    layoutId="host-space-tab-underline"
                    transition={sectionUnderlineTransition}
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-primary"
                  />
                )}
              </TabsTrigger>
            );
          })}
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview" className="pt-4 space-y-4">
          <HostSpaceOverviewTab
            space={space}
            carSlots={carSlots}
            bikeSlots={bikeSlots}
            onEdit={() => setEditingSpace(space)}
            onEditSlots={() => setManagingSlotsOpen(true)}
            editButtonRef={editDetailsButtonRef}
            editSlotsButtonRef={editSlotsButtonRef}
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
        slotsStale={slotsStale}
        refreshingSlots={refreshingSlots}
        onRefresh={handleRefreshSlots}
        onClose={() => setManagingSlotsOpen(false)}
        onChanged={handleSlotsChanged}
        returnFocusRef={editSlotsButtonRef}
      />

      <EditSpaceDialog
        space={editingSpace}
        onClose={() => setEditingSpace(null)}
        onSaved={() => {
          setEditingSpace(null);
          onChanged();
        }}
        returnFocusRef={editDetailsButtonRef}
      />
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
  <div className="bg-card border border-border rounded-card p-4 space-y-1.5 min-w-0">
    <span className="flex items-center gap-1.5 text-xs text-muted-foreground flex-wrap">
      {icon}
      <span>{label}</span>
      {tooltip && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={`About ${label.toLowerCase()}`}
              className="text-muted-foreground hover:text-foreground inline-flex items-center justify-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
    <p className="text-xl font-semibold text-foreground tabular-nums">{value}</p>
  </div>
);

export default HostDashboardSpaceOverview;