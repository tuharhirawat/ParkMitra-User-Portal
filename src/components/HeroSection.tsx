import { FormEvent, useState } from "react";
import { motion } from "framer-motion";
import { Search, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import heroBg from "@/assets/hero-bg.jpg";
import AnnouncementBanner from "@/components/AnnouncementBanner";
import { useParkingSpaceStats } from "@/hooks/useParkingSpaces";

const HeroSection = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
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
    <section className="relative min-h-[90vh] flex flex-col overflow-hidden -mt-6">

      <div className="absolute inset-0">
        <img
          src={heroBg}
          alt="Aerial city parking"
          className="w-full h-full object-cover"
          width={1920}
          height={1080}
        />

        <div className="absolute inset-0 bg-black/60" />
      </div>

      {/* in-flow top banner so long notices never overlap hero content */}
      <div className="relative z-20 w-full pt-3 sm:pt-4 md:pt-6 px-3 sm:px-4 flex justify-center">
        <AnnouncementBanner />
      </div>

      <div className="relative z-10 flex-1 flex items-center justify-center">
        <div className="container mx-auto px-4 text-center pt-5 sm:pt-10 pb-8 sm:pb-14 md:pb-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <span className="inline-block px-3.5 py-1 sm:px-4 sm:py-1.5 rounded-full bg-primary/25 text-white text-xs sm:text-sm font-medium mb-4 sm:mb-6 backdrop-blur-sm border border-primary/40">
              🚗 India's #1 Peer-to-Peer Parking Platform
            </span>
            <h1 className="font-display text-3xl sm:text-4xl md:text-6xl lg:text-7xl font-extrabold text-white mb-4 sm:mb-6 leading-tight">
              Park Anywhere.<br />
              <span className="text-accent">Earn Everywhere.</span>
            </h1>
            <p className="text-base sm:text-lg md:text-xl text-white/85 max-w-2xl mx-auto mb-6 sm:mb-10">
              Find safe, affordable parking in seconds - or turn your unused space into passive income. Park Mitra connects travelers with local hosts.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="max-w-2xl mx-auto"
          >
            <form
              onSubmit={handleSearch}
              className="bg-background rounded-2xl p-2 card-shadow flex flex-col sm:flex-row gap-2"
            >
              <div className="flex-1 flex items-center gap-2 px-4 py-3 rounded-xl bg-muted">
                <MapPin className="w-5 h-5 text-primary shrink-0" />

                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Where do you need parking?"
                  aria-label="Where do you need parking?"
                  className="w-full bg-transparent text-foreground placeholder:text-muted-foreground outline-none text-sm"
                />
              </div>

              <Button
                type="submit"
                size="lg"
                className="rounded-xl gap-2 px-8"
              >
                <Search className="w-4 h-4" />
                Search
              </Button>
            </form>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 sm:gap-8 mt-6 sm:mt-10 text-white/80 text-xs sm:text-sm"
          >
            <span className={isStatsLoading ? "animate-pulse" : undefined}>✓ {spacesLabel}</span>
            <span className={isStatsLoading ? "animate-pulse" : undefined}>✓ {citiesLabel}</span>
            <span>✓ Verified Hosts</span>
          </motion.div>

        </div>
      </div>
    </section>
  );
};

export default HeroSection;