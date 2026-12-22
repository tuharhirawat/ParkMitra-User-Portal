import { GoogleMap, LoadScript, Circle } from "@react-google-maps/api";
import { MapPin } from "lucide-react";
import { getApproximateLocation } from "@/lib/locationPrivacy";

type Props = {
  lat: number;
  lng: number;
};

export default function ApproximateLocationMap({ lat, lng }: Props) {
  const approx = getApproximateLocation(lat, lng);

  return (
    <LoadScript
      googleMapsApiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
    >
      <div className="rounded-card overflow-hidden border border-border bg-card">
        <div className="w-full h-[220px] sm:h-[260px] lg:h-[280px]">
          <GoogleMap
            mapContainerStyle={{
              width: "100%",
              height: "100%",
            }}
            center={approx}
            zoom={16}
            options={{
              disableDefaultUI: true,
              clickableIcons: false,
            }}
          >
            <Circle center={approx} radius={300} />
          </GoogleMap>
        </div>

        <div className="px-4 py-3 border-t border-border text-[13px] text-muted-foreground flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span>Approximate area shown • Exact location revealed after booking</span>
        </div>
      </div>
    </LoadScript>
  );
}