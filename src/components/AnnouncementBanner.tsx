import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { X, AlertTriangle, ArrowRight } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useActiveBanners } from "@/hooks/useActiveBanners";
import { resolveSafeBannerLink } from "@/lib/bannerSafety";

function readDismissedFromStorage(key: string): boolean {
  try {
    return sessionStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

function writeDismissedToStorage(key: string): void {
  try {
    sessionStorage.setItem(key, "true");
  } catch {
    // Ignore storage errors (e.g. private browsing / restricted storage)
  }
}

const AnnouncementBanner = () => {
  const { user } = useAuth();
  const { maintenanceBanners } = useActiveBanners();
  const [localDismissedIds, setLocalDismissedIds] = useState<string[]>([]);

  const userScope = user?.userId || "guest";

  useEffect(() => {
    setLocalDismissedIds([]);
  }, [userScope]);

  const activeBanner = maintenanceBanners.find((banner) => {
    if (localDismissedIds.includes(banner.id)) {
      return false;
    }
    const storageKey = `banner-dismissed-${userScope}-${banner.id}`;
    return !readDismissedFromStorage(storageKey);
  });

  const handleClose = useCallback(
    (bannerId: string) => {
      const storageKey = `banner-dismissed-${userScope}-${bannerId}`;
      writeDismissedToStorage(storageKey);
      setLocalDismissedIds((prev) =>
        prev.includes(bannerId) ? prev : [...prev, bannerId],
      );
    },
    [userScope],
  );

  if (!activeBanner) {
    return null;
  }

  const safeLink = resolveSafeBannerLink(activeBanner.linkUrl);

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full max-w-3xl mx-auto"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={activeBanner.id}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25 }}
          className="relative rounded-xl sm:rounded-2xl border border-white/20 bg-black/55 backdrop-blur-xl shadow-lg px-3 py-2.5 sm:px-5 sm:py-3"
        >
          <div className="flex items-start sm:items-center gap-2 sm:gap-3 pr-9 sm:pr-10">
            <div className="flex p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-amber-400/15 shrink-0 mt-0.5 sm:mt-0">
              <AlertTriangle
                className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300"
                aria-hidden="true"
              />
            </div>

            <div className="flex-1 min-w-0 text-left flex flex-wrap items-center gap-x-2.5 gap-y-0.5 sm:gap-x-3 sm:gap-y-1">
              <p className="text-xs sm:text-sm text-white/95 leading-snug break-words">
                {activeBanner.title}
              </p>

              {safeLink &&
                (safeLink.kind === "internal" ? (
                  <Link
                    to={safeLink.to}
                    className="inline-flex items-center gap-1 min-h-[32px] py-0.5 sm:min-h-[36px] sm:py-1 text-xs sm:text-sm font-medium text-accent underline underline-offset-4 hover:text-accent/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md whitespace-nowrap"
                  >
                    Learn more
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <a
                    href={safeLink.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 min-h-[32px] py-0.5 sm:min-h-[36px] sm:py-1 text-xs sm:text-sm font-medium text-accent underline underline-offset-4 hover:text-accent/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md whitespace-nowrap"
                  >
                    Learn more
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                ))}
            </div>
          </div>

          <button
            type="button"
            aria-label="Dismiss notice"
            onClick={() => handleClose(activeBanner.id)}
            className="absolute top-1 right-1 sm:top-1/2 sm:-translate-y-1/2 sm:right-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
          </button>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default AnnouncementBanner;