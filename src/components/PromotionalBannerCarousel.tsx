import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Sparkles, Megaphone } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import { useActiveBanners, type ActiveBanner } from "@/hooks/useActiveBanners";
import {
  resolveSafeBannerImageUrl,
  resolveSafeBannerLink,
} from "@/lib/bannerSafety";
import { cn } from "@/lib/utils";

const AUTO_ADVANCE_MS = 6000;

interface BannerCardProps {
  banner: ActiveBanner;
  isFirst: boolean;
  imageFailed: boolean;
  onImageError: (id: string) => void;
}

function PromoBannerCard({
  banner,
  isFirst,
  imageFailed,
  onImageError,
}: BannerCardProps) {
  const safeLink = resolveSafeBannerLink(banner.linkUrl);
  const safeImageUrl = resolveSafeBannerImageUrl(banner.imageUrl);
  const showImage = Boolean(safeImageUrl && !imageFailed);
  const typeLabel = banner.bannerType === "offer" ? "Offer" : "Announcement";
  const alt = banner.altText?.trim() ? banner.altText.trim() : "";

  const cardInner = (
    <div className="relative aspect-video w-full overflow-hidden rounded-card border border-border bg-card">
      {showImage ? (
        <img
          src={safeImageUrl!}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={isFirst ? "eager" : "lazy"}
          width={1280}
          height={720}
          onError={() => onImageError(banner.id)}
          className={cn(
            "h-full w-full object-cover",
            safeLink &&
              "transition-transform [transition-duration:220ms] ease-oxford group-hover:scale-[1.02]",
          )}
        />
      ) : (
        <div
          aria-hidden="true"
          className="h-full w-full bg-footer flex items-start justify-end p-5"
        >
          {banner.bannerType === "offer" ? (
            <Sparkles className="w-6 h-6 text-footer-muted/60" />
          ) : (
            <Megaphone className="w-6 h-6 text-footer-muted/60" />
          )}
        </div>
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/10"
      />

      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <span className="block text-xs font-medium tracking-wide text-white/85 mb-1">
            {typeLabel}
          </span>
          <h3 className="font-display text-base sm:text-lg font-semibold text-white leading-snug line-clamp-2">
            {banner.title}
          </h3>
        </div>

        {safeLink && (
          <span
            aria-hidden="true"
            className="shrink-0 w-9 h-9 rounded-control bg-footer/80 border border-white/15 text-footer-text flex items-center justify-center group-hover:bg-footer transition-colors [transition-duration:140ms]"
          >
            <ArrowUpRight className="w-4 h-4" />
          </span>
        )}
      </div>
    </div>
  );

  const wrapLink = (children: ReactNode) => {
    if (!safeLink) {
      return <div className="block w-full">{children}</div>;
    }

    const linkClasses =
      "group block w-full rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

    if (safeLink.kind === "internal") {
      return (
        <Link to={safeLink.to} className={linkClasses}>
          {children}
        </Link>
      );
    }

    return (
      <a
        href={safeLink.href}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClasses}
      >
        {children}
      </a>
    );
  };

  return wrapLink(cardInner);
}

const PromotionalBannerCarousel = () => {
  const { promoBanners } = useActiveBanners();
  const [carouselApi, setCarouselApi] = useState<CarouselApi>();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [snapCount, setSnapCount] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, true>>({});

  const handleImageError = useCallback((id: string) => {
    setFailedImages((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    if (!carouselApi) return;

    const syncState = () => {
      setSnapCount(carouselApi.scrollSnapList().length);
      setSelectedIndex(carouselApi.selectedScrollSnap());
    };

    syncState();
    carouselApi.on("select", syncState);
    carouselApi.on("reInit", syncState);

    return () => {
      carouselApi.off("select", syncState);
      carouselApi.off("reInit", syncState);
    };
  }, [carouselApi, promoBanners.length]);

  useEffect(() => {
    if (
      !carouselApi ||
      promoBanners.length < 2 ||
      isPaused ||
      prefersReducedMotion
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      carouselApi.scrollNext();
    }, AUTO_ADVANCE_MS);

    return () => window.clearInterval(timer);
  }, [carouselApi, promoBanners.length, isPaused, prefersReducedMotion]);

  if (promoBanners.length === 0) {
    return null;
  }

  if (promoBanners.length === 1) {
    const singleBanner = promoBanners[0];
    return (
      <section
        aria-label="Offers and announcements"
        className="pt-10 pb-2 sm:pt-12 sm:pb-4 bg-background"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto">
            <PromoBannerCard
              banner={singleBanner}
              isFirst
              imageFailed={Boolean(failedImages[singleBanner.id])}
              onImageError={handleImageError}
            />
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Offers and announcements"
      className="pt-10 pb-2 sm:pt-12 sm:pb-4 bg-background"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") {
          setIsPaused(true);
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") {
          setIsPaused(false);
        }
      }}
      onFocusCapture={(e) => {
        try {
          if (
            e.target instanceof HTMLElement &&
            e.target.matches(":focus-visible")
          ) {
            setIsPaused(true);
          }
        } catch {
          // Ignore selector errors in environments without :focus-visible
        }
      }}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPaused(false);
        }
      }}
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <Carousel
          setApi={setCarouselApi}
          opts={{ align: "start", loop: true }}
          aria-label="Offers and announcements"
          className="w-full"
        >
          <CarouselContent className="ml-0 md:-ml-5">
            {promoBanners.map((banner, index) => (
              <CarouselItem
                key={banner.id}
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${promoBanners.length}: ${banner.title}`}
                className="pl-0 md:pl-5 basis-full md:basis-1/2"
              >
                <PromoBannerCard
                  banner={banner}
                  isFirst={index === 0}
                  imageFailed={Boolean(failedImages[banner.id])}
                  onImageError={handleImageError}
                />
              </CarouselItem>
            ))}
          </CarouselContent>

          <CarouselPrevious
            aria-label="Previous offer or announcement"
            className="left-2 sm:left-3 h-11 w-11 min-h-[44px] min-w-[44px] bg-card/95 hover:bg-card text-foreground border border-border shadow-sm transition-colors [transition-duration:140ms] focus-visible:ring-2 focus-visible:ring-ring"
          />
          <CarouselNext
            aria-label="Next offer or announcement"
            className="right-2 sm:right-3 h-11 w-11 min-h-[44px] min-w-[44px] bg-card/95 hover:bg-card text-foreground border border-border shadow-sm transition-colors [transition-duration:140ms] focus-visible:ring-2 focus-visible:ring-ring"
          />
        </Carousel>

        {snapCount > 1 && (
          <div
            className="flex items-center justify-center gap-1 mt-2"
            role="group"
            aria-label="Slide pagination"
          >
            {Array.from({ length: snapCount }).map((_, idx) => {
              const isCurrent = idx === selectedIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Go to slide ${idx + 1} of ${snapCount}`}
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => carouselApi?.scrollTo(idx)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-control focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span
                    className={cn(
                      "block h-1.5 rounded-full transition-[width,background-color] [transition-duration:180ms] ease-oxford",
                      isCurrent
                        ? "w-6 bg-primary"
                        : "w-2 bg-border hover:bg-muted-foreground",
                    )}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default PromotionalBannerCarousel;
