import {
  GoogleMap,
  LoadScript,
  Marker,
} from "@react-google-maps/api";
import { toast } from "sonner";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

const libraries: ("places")[] = ["places"];

const defaultCenter = {
  lat: 17.6868,
  lng: 83.2185,
};

export type MapWithSearchHandle = {
  useCurrentLocation: () => void;
  isLoadingLocation: boolean;
};

type MapWithSearchProps = {
  onSelect: (loc: { lat: number; lng: number; address: string }) => void;
  initialLocation?: { lat: number; lng: number; address: string };
  onLoadingChange?: (loading: boolean) => void;
};

const MapWithSearch = forwardRef<MapWithSearchHandle, MapWithSearchProps>(
  ({ onSelect, initialLocation, onLoadingChange }, ref) => {
    const [map, setMap] = useState<google.maps.Map | null>(null);
    const [position, setPosition] = useState(
      initialLocation
        ? { lat: initialLocation.lat, lng: initialLocation.lng }
        : defaultCenter
    );

    const [query, setQuery] = useState("");
    const [suggestions, setSuggestions] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [loadingLocation, setLoadingLocation] = useState(false);

    const autoService = useRef<google.maps.places.AutocompleteService | null>(null);
    const placesService = useRef<google.maps.places.PlacesService | null>(null);

    // Sync initial location
    useEffect(() => {
      if (!initialLocation) return;

      const newPos = {
        lat: initialLocation.lat,
        lng: initialLocation.lng,
      };

      setPosition(newPos);
      setQuery(initialLocation.address);
      map?.panTo(newPos);
    }, [initialLocation, map]);

    // Initialize services
    const handleMapLoad = (mapInstance: google.maps.Map) => {
      setMap(mapInstance);

      autoService.current = new google.maps.places.AutocompleteService();
      placesService.current = new google.maps.places.PlacesService(mapInstance);
    };

    // Debounced search
    useEffect(() => {
      if (!query || !autoService.current) {
        setSuggestions([]);
        return;
      }

      const timeout = setTimeout(() => {
        setLoading(true);

        autoService.current!.getPlacePredictions(
          {
            input: query,
            componentRestrictions: { country: "in" },
          },
          (predictions, status) => {
            setLoading(false);

            if (status === "OVER_QUERY_LIMIT") {
              window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
            }

            if (status !== "OK" || !predictions) {
              setSuggestions([]);
              return;
            }

            setSuggestions(predictions);
          }
        );
      }, 300);

      return () => clearTimeout(timeout);
    }, [query]);

    // Select place
    const handleSelectPlace = (placeId: string, description: string) => {
      if (!placesService.current) return;

      placesService.current.getDetails(
        {
          placeId,
          fields: ["geometry", "formatted_address"],
        },
        (place, status) => {
          if (status === "OVER_QUERY_LIMIT") {
            window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
          }
          if (status !== "OK" || !place?.geometry) return;

          const lat = place.geometry.location!.lat();
          const lng = place.geometry.location!.lng();

          const newPos = { lat, lng };
          setPosition(newPos);
          map?.panTo(newPos);

          const address = place.formatted_address || description;

          setQuery(address);
          setSuggestions([]);

          onSelect({ lat, lng, address });
        }
      );
    };

    // Marker drag
    const handleMarkerDrag = (e: google.maps.MapMouseEvent) => {
      if (!e.latLng) return;

      const lat = e.latLng.lat();
      const lng = e.latLng.lng();

      const newPos = { lat, lng };
      setPosition(newPos);

      const geocoder = new google.maps.Geocoder();

      geocoder.geocode({ location: newPos }, (results, status) => {
        if (status === "OVER_QUERY_LIMIT") {
          window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
        }
        if (status === "OK" && results?.[0]) {
          const address = results[0].formatted_address;

          setQuery(address);
          onSelect({ lat, lng, address });
        }
      });
    };

    // Current location
    const getCurrentLocation = () => {
      if (!navigator.geolocation) {
        toast.error("Geolocation not supported");
        return;
      }

      if (loadingLocation) return;

      setLoadingLocation(true);
      onLoadingChange?.(true);

      const toastId = toast.loading("📍 Getting your precise location...");

      let attempts = 0;
      const maxAttempts = 4;
      let bestResult: GeolocationCoordinates | null = null;

      const tryFetch = () => {
        attempts++;

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { accuracy } = pos.coords;

          // ✅ Always keep best result
          if (!bestResult || accuracy < bestResult.accuracy) {
            bestResult = pos.coords;
          }

          // ✅ If accuracy is GOOD → stop immediately
          if (accuracy <= 120) {
            finalizeLocation(pos.coords, toastId);
            return;
          }

          // 🔁 Retry silently
          if (attempts < maxAttempts) {
            setTimeout(tryFetch, 1200);
          } else {
            // ⚠️ fallback to best available
            finalizeLocation(bestResult!, toastId);
          }
        },
        (error) => {
          setLoadingLocation(false);
          onLoadingChange?.(false);

          let message = "Failed to get location";

          if (error.code === error.PERMISSION_DENIED) {
            message = "Location permission denied";
          } else if (error.code === error.TIMEOUT) {
            message = "Location request timed out";
          }

          toast.error(message, { id: toastId });
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      );
    };

    const finalizeLocation = (
      coords: GeolocationCoordinates,
      toastId: string | number
    ) => {
    const { latitude, longitude, accuracy } = coords;

    const newPos = { lat: latitude, lng: longitude };
      setPosition(newPos);
      map?.panTo(newPos);

    const geocoder = new google.maps.Geocoder();

    geocoder.geocode({ location: newPos }, (results, status) => {
      setLoadingLocation(false);
      onLoadingChange?.(false);

      if (status === "OVER_QUERY_LIMIT") {
        window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
      }

      if (status === "OK" && results?.length) {
        const address = results[0].formatted_address;

        setQuery(address);
        onSelect({ lat: latitude, lng: longitude, address });

        toast.success("Location fetched successfully", { id: toastId });
      } else {
        toast.error("Unable to fetch address", { id: toastId });
      }
      });
    };

    tryFetch();
    };

    useImperativeHandle(ref, () => ({
      useCurrentLocation: getCurrentLocation,
      isLoadingLocation: loadingLocation,
    }));

    return (
      <LoadScript
        googleMapsApiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
        libraries={libraries}
      >
        <div className="flex h-full flex-col gap-3">
          {/* SEARCH */}
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search location..."
              aria-label="Search location"
              className="w-full min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-control bg-card text-foreground placeholder:text-muted-foreground border border-input text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
            />

            {suggestions.length > 0 && (
              <div className="absolute z-50 w-full bg-popover border border-border rounded-control mt-1.5 max-h-60 overflow-auto shadow-md">
                {suggestions.map((item) => (
                  <button
                    key={item.place_id}
                    type="button"
                    onClick={() =>
                      handleSelectPlace(item.place_id, item.description)
                    }
                    className="w-full text-left px-3.5 py-2.5 cursor-pointer hover:bg-secondary/60 text-sm text-popover-foreground transition-colors"
                  >
                    {item.description}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                Searching...
              </div>
            )}
          </div>

          {/* MAP */}
          <div className="flex-1 min-h-0">
            <GoogleMap
              mapContainerStyle={{ width: "100%", height: "100%" }}
              center={position}
              zoom={15}
              onLoad={handleMapLoad}
            >
              <Marker
                position={position}
                draggable
                onDragEnd={handleMarkerDrag}
              />
            </GoogleMap>
          </div>

          {/* Loading location */}
          {loadingLocation && (
            <div className="text-center text-sm text-primary animate-pulse">
              Getting precise GPS signal...
            </div>
          )}
        </div>
      </LoadScript>
    );
  }
);

MapWithSearch.displayName = "MapWithSearch";

export default MapWithSearch;