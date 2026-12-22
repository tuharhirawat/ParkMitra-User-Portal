import { FormEvent, useState } from "react";
import { motion } from "framer-motion";
import { Search, MapPin, Car } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import heroParking from "@/assets/images/hero_parking_architecture.webp";
import AnnouncementBanner from "@/components/AnnouncementBanner";
import { useParkingSpaceStats } from "@/hooks/useParkingSpaces";

const HeroSection = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [imageError, setImageError] = useState(false);
  const { data: stats, isLoading: isStatsLoading } = useParkingSpaceStats();

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/search");
    }
  };

  const spacesLabel = isStatsLoading
    ? "Loading spaces..."
    : typeof stats?.activeSpaces === "number"
      ? `${stats.activeSpaces.toLocaleString("en-IN")} ${stats.activeSpaces === 1 ? "Space" : "Spaces"}`
      : "Verified Spaces";

  const citiesLabel = isStatsLoading
    ? "Loading cities..."
    : typeof stats?.activeCities === "number"
      ? `${stats.activeCities.toLocaleString("en-IN")} ${stats.activeCities === 1 ? "City" : "Cities"}`
      : "Active Cities";

  return (
    <section className="bg-background border-b border-border">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 pt-6 pb-10 sm:pt-8 sm:pb-14 lg:py-16">
        {/* In-flow top notice so long maintenance messages never overlap the hero */}
        <div className="mb-6 flex justify-center empty:hidden">
          <AnnouncementBanner />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] gap-8 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}
            className="min-w-0"
          >
            <h1 className="font-display text-[34px] sm:text-[42px] lg:text-[52px] font-semibold leading-[1.1] tracking-tight text-foreground text-balance">
              Park Anywhere.
              <br />
              <span className="text-primary">Earn Everywhere.</span>
            </h1>

            <p className="mt-4 sm:mt-5 text-[15px] sm:text-base leading-[1.6] text-muted-foreground max-w-[54ch]">
              Find safe, affordable parking in seconds - or turn your unused space into passive income. Park Mitra connects travelers with local hosts.
            </p>

            <form
              onSubmit={handleSearch}
              className="mt-6 sm:mt-8 max-w-xl bg-card border border-input rounded-card p-1.5 flex flex-col sm:flex-row gap-2 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-1 focus-within:ring-offset-background transition-shadow [transition-duration:140ms]"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3 min-h-[44px]">
                <MapPin className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Where do you need parking?"
                  aria-label="Where do you need parking?"
                  className="w-full bg-transparent text-[15px] text-foreground placeholder:text-muted-foreground outline-none"
                />
              </div>

              <Button type="submit" size="lg" className="min-h-[44px] px-6 shrink-0">
                <Search className="w-4 h-4" aria-hidden="true" />
                Search
              </Button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] sm:text-sm text-muted-foreground tabular-nums">
              <span className={isStatsLoading ? "animate-pulse" : undefined}>{spacesLabel}</span>
              <span aria-hidden="true" className="text-border">·</span>
              <span className={isStatsLoading ? "animate-pulse" : undefined}>{citiesLabel}</span>
              <span aria-hidden="true" className="text-border">·</span>
              <span>Verified Hosts</span>
            </div>
          </motion.div>

          <div className="relative w-full aspect-[4/3] overflow-hidden rounded-card border border-border bg-secondary">
            {!imageError ? (
              <img
                src={heroParking}
                alt="Covered residential courtyard parking bay with parked compact cars beside a warm stone building in morning light"
                className="w-full h-full object-cover"
                width={1200}
                height={896}
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-muted-foreground">
                <Car className="w-8 h-8 opacity-50" aria-hidden="true" />
                <span className="text-sm">Neighborhood parking spaces</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;