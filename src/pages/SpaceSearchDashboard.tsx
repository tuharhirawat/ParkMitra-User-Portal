import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import ParkingCard from "@/components/ParkingCard";
import { Button } from "@/components/ui/button";
import { MapPin, SlidersHorizontal, X } from "lucide-react";
import { useParkingSpaces } from "@/hooks/useParkingSpaces";
import ParkingCardSkeleton from "@/components/SkeletonLoaders/ParkingCardSkeleton";
import SearchableDropdown from "@/components/ui/SearchableDropdown";
import Pagination from "@/components/Pagination";
import {
  getStates,
  getCitiesByState,
  type State,
  type City,
} from "@/services/locationService";
import { getErrorMessage } from "@/services/api";
import { VehicleType, VEHICLE_TYPE_META } from "@/enums/vehicleTypeEnum";
import { cn } from "@/lib/utils";

const SpaceSearchDashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";
  const prevUrlQueryRef = useRef(urlQuery);
  const [query, setQuery] = useState(urlQuery);
  const [searchInput, setSearchInput] = useState(urlQuery);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleType | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [userLocation, setUserLocation] =
    useState<{
      lat: number;
      lng: number;
    } | null>(null);
  const [page, setPage] = useState(1);
  const [states, setStates] = useState<State[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [selectedStateId, setSelectedStateId] = useState("");
  const [selectedCityId, setSelectedCityId] = useState("");
  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [statesError, setStatesError] = useState<string | null>(null);
  const [citiesError, setCitiesError] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedStateId) {
      setCities([]);
      setSelectedCityId("");
      setCitiesError(null);
      return;
    }

    let cancelled = false;
    const loadCities = async () => {
      try {
        setLoadingCities(true);
        setCitiesError(null);

        const data = await getCitiesByState(selectedStateId);
        if (!cancelled) {
          setCities(data);
        }
      } catch (error) {
        if (!cancelled) {
          setCities([]);
          setCitiesError(getErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setLoadingCities(false);
        }
      }
    };

    loadCities();
    return () => {
      cancelled = true;
    };
  }, [selectedStateId]);

  useEffect(() => {
    let cancelled = false;
    const loadStates = async () => {
      try {
        setLoadingStates(true);
        setStatesError(null);

        const data = await getStates();
        if (!cancelled) {
          setStates(data);
        }
      } catch (error) {
        if (!cancelled) {
          setStates([]);
          setStatesError(getErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setLoadingStates(false);
        }
      }
    };

    loadStates();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (prevUrlQueryRef.current !== urlQuery) {
      prevUrlQueryRef.current = urlQuery;
      setSearchInput(urlQuery);
      setQuery(urlQuery);
      setPage(1);
    }
  }, [urlQuery]);

  useEffect(() => {
    if (searchInput === query) return;

    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      setQuery(trimmed);
      setPage(1);
      prevUrlQueryRef.current = trimmed;

      const nextParams = new URLSearchParams(searchParams);
      if (trimmed) {
        nextParams.set("q", trimmed);
      } else {
        nextParams.delete("q");
      }
      setSearchParams(nextParams, { replace: true });
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput, query, searchParams, setSearchParams]);

  const {
    data,
    isLoading,
    isError,
  } = useParkingSpaces({
    page,
    search: query,
    cityId: selectedCityId || undefined,
    vehicleType: selectedVehicle,
  });

  const spaces = data?.items ?? [];

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setUserLocation(null);
      }
    );
  }, []);

  return (
    <div className="bg-background">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-6">
        <h1 className="font-display text-[30px] sm:text-[32px] font-semibold tracking-tight text-foreground mb-5">
          Find Parking
        </h1>

        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="flex-1 flex items-center gap-2.5 px-3.5 min-h-[44px] h-11 rounded-control bg-card border border-input focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background transition-shadow [transition-duration:140ms]">
            <MapPin className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <input
              type="text"
              placeholder="Search by city, area, or name..."
              aria-label="Search by city, area, or name"
              value={searchInput}
              onChange={e => {
                setSearchInput(e.target.value);
              }}
              className="w-full bg-transparent text-foreground placeholder:text-muted-foreground outline-none text-[15px] sm:text-sm min-w-0"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                className="min-w-[36px] min-h-[36px] -mr-1.5 flex items-center justify-center rounded-control text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors [transition-duration:140ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring shrink-0"
                onClick={() => {
                  setSearchInput("");
                  setQuery("");
                  setPage(1);
                  prevUrlQueryRef.current = "";
                  const nextParams = new URLSearchParams(searchParams);
                  nextParams.delete("q");
                  setSearchParams(nextParams, { replace: true });
                }}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            aria-expanded={showFilters}
            aria-controls="search-filters-panel"
            className={cn(
              "min-h-[44px] h-11 px-4 gap-2 shrink-0",
              showFilters && "bg-accent text-accent-foreground border-primary/40 hover:bg-accent",
            )}
            onClick={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            Filters
          </Button>
        </div>

        <AnimatePresence initial={false}>
          {showFilters && (
            <motion.div
              id="search-filters-panel"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.2, 0.7, 0.2, 1] }}
              className="overflow-hidden"
            >
              <div className="bg-card border border-border rounded-card p-4 sm:p-5 space-y-4 mb-6">
                {/* State + City */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="min-w-0">
                    <span className="text-[13px] font-medium text-foreground mb-1.5 block">
                      State
                    </span>

                    <SearchableDropdown
                      value={selectedStateId}
                      options={states}
                      placeholder="Select state"
                      searchPlaceholder="Search state..."
                      disabled={loadingStates}
                      onChange={(stateId) => {
                        setSelectedStateId(stateId);
                        setSelectedCityId("");
                        setPage(1);
                      }}
                    />
                    {statesError && (
                      <p role="alert" className="mt-1.5 text-xs text-danger">
                        {statesError}
                      </p>
                    )}
                  </div>

                  <div className="min-w-0">
                    <span className="text-[13px] font-medium text-foreground mb-1.5 block">
                      City
                    </span>

                    <SearchableDropdown
                      value={selectedCityId}
                      options={cities}
                      placeholder={
                        !selectedStateId
                          ? "Select state first"
                          : "Select city"
                      }
                      searchPlaceholder="Search city..."
                      disabled={!selectedStateId || loadingCities}
                      onChange={(cityId) => {
                        setSelectedCityId(cityId);
                        setPage(1);
                      }}
                    />
                    {citiesError && (
                      <p role="alert" className="mt-1.5 text-xs text-danger">
                        {citiesError}
                      </p>
                    )}
                  </div>
                </div>

                {/* Vehicle Type */}
                <div>
                  <span className="text-[13px] font-medium text-foreground mb-1.5 block">
                    Vehicle Type
                  </span>

                  <div className="flex flex-wrap gap-2">
                    {Object.values(VehicleType).map((type) => {
                      const { label, icon: Icon } = VEHICLE_TYPE_META[type];
                      const isSelected = selectedVehicle === type;

                      return (
                        <Button
                          key={type}
                          type="button"
                          variant="outline"
                          aria-pressed={isSelected}
                          className={cn(
                            "gap-2 min-h-[44px] sm:min-h-[40px] px-4",
                            isSelected &&
                              "bg-accent text-accent-foreground border-primary/40 hover:bg-accent",
                          )}
                          onClick={() => {
                            setSelectedVehicle(selectedVehicle === type ? null : type);
                            setPage(1);
                          }}
                        >
                          <Icon className="w-4 h-4" aria-hidden="true" />
                          {label}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-foreground tabular-nums">
            {isLoading
              ? "Loading..."
              : `${data?.totalCount ?? 0} Parking Space${(data?.totalCount ?? 0) !== 1 ? "s" : ""} Found`}
          </h2>
        </div>

        {isError ? (
          <div
            role="alert"
            className="rounded-card border border-danger-border bg-danger-surface text-danger py-12 px-6 text-center"
          >
            <p className="text-base font-medium">
              Failed to load parking spaces.
            </p>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <ParkingCardSkeleton key={index} />
            ))}
          </div>
        ) : (
          <>
            {spaces.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
                {spaces.map(s => (
                  <ParkingCard
                    key={s.id}
                    space={s}
                    userLocation={userLocation}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-card border border-border bg-card py-14 px-6 text-center">
                <p className="text-muted-foreground text-base">
                  No parking spaces available.
                </p>
              </div>
            )}

            {data && (
              <div className="mt-8">
                <Pagination
                  currentPage={page}
                  totalPages={data.totalPages}
                  onPageChange={(p) => {
                    setPage(p);
                    window.scrollTo({
                      top: 0,
                      behavior: "smooth",
                    });
                  }}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SpaceSearchDashboard;
