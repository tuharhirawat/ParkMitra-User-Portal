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
      className="w-full"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={activeBanner.id}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: [0.2, 0.7, 0.2, 1] }}
          className="relative rounded-card border border-warning-border bg-warning-surface text-warning px-4 py-2.5 sm:px-5 sm:py-3"
        >
          <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 pr-10">
            <AlertTriangle
              className="w-4 h-4 text-warning shrink-0 mt-0.5 sm:mt-0"
              aria-hidden="true"
            />

            <div className="flex-1 min-w-0 text-left flex flex-wrap items-center gap-x-3 gap-y-0.5 sm:gap-y-1">
              <p className="text-[13px] sm:text-sm font-medium text-warning leading-snug break-words">
                {activeBanner.title}
              </p>

              {safeLink &&
                (safeLink.kind === "internal" ? (
                  <Link
                    to={safeLink.to}
                    className="inline-flex items-center gap-1 min-h-[32px] py-0.5 sm:min-h-[36px] sm:py-1 text-[13px] sm:text-sm font-semibold text-warning underline underline-offset-4 hover:opacity-80 transition-opacity [transition-duration:140ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm whitespace-nowrap"
                  >
                    Learn more
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <a
                    href={safeLink.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 min-h-[32px] py-0.5 sm:min-h-[36px] sm:py-1 text-[13px] sm:text-sm font-semibold text-warning underline underline-offset-4 hover:opacity-80 transition-opacity [transition-duration:140ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm whitespace-nowrap"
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
            className="absolute top-1 right-1 sm:top-1/2 sm:-translate-y-1/2 sm:right-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-control text-warning hover:bg-warning/10 transition-colors [transition-duration:140ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default AnnouncementBanner;