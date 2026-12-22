import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import NoImagePlaceholder from "@/components/NoImagePlaceholder";

interface Props {
  title: string;
  images?: string[];
  image?: string;
}

const SpaceImageCarousel = ({ title, images, image }: Props) => {
  const galleryImages = images?.length ? images : image ? [image] : [];
  const [activeImage, setActiveImage] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const prevImage = () => {
    setDirection(-1);
    setActiveImage((prev) => (prev === 0 ? galleryImages.length - 1 : prev - 1));
  };

  const nextImage = () => {
    setDirection(1);
    setActiveImage((prev) => (prev === galleryImages.length - 1 ? 0 : prev + 1));
  };

  const goToImage = (index: number) => {
    if (index === activeImage) return;
    setDirection(index > activeImage ? 1 : -1);
    setActiveImage(index);
  };

  if (!galleryImages.length) return null;

  const currentUrl = galleryImages[activeImage];
  const hasFailed = Boolean(failedUrls[currentUrl]);

  return (
    <div className="rounded-card overflow-hidden bg-card border border-border">
      <div className="relative w-full aspect-[16/10] overflow-hidden bg-muted">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={`${activeImage}-${currentUrl}`}
            custom={direction}
            initial={{ opacity: 0, x: direction * 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -10 }}
            transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
            className="w-full h-full"
          >
            {hasFailed ? (
              <NoImagePlaceholder />
            ) : (
              <img
                src={currentUrl}
                alt={title}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedUrls((prev) => ({ ...prev, [currentUrl]: true }))
                }
                className="w-full h-full object-cover"
              />
            )}
          </motion.div>
        </AnimatePresence>

        {galleryImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevImage}
              aria-label="Previous photo"
              className="absolute left-3 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-control bg-card/95 border border-border text-foreground transition-[background-color,border-color,transform] [transition-duration:140ms] ease-oxford hover:bg-card hover:border-primary/40 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={nextImage}
              aria-label="Next photo"
              className="absolute right-3 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-control bg-card/95 border border-border text-foreground transition-[background-color,border-color,transform] [transition-duration:140ms] ease-oxford hover:bg-card hover:border-primary/40 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>

            <div
              aria-live="polite"
              className="absolute bottom-3 right-3 px-2.5 py-1 rounded-status bg-footer/85 text-footer-text text-xs font-medium tabular-nums"
            >
              {activeImage + 1} / {galleryImages.length}
            </div>
          </>
        )}
      </div>

      {galleryImages.length > 1 && (
        <div
          role="tablist"
          aria-label="Space photos"
          className="p-3 border-t border-border bg-card flex gap-2 overflow-x-auto"
        >
          {galleryImages.map((img, index) => {
            const isActive = activeImage === index;
            const thumbFailed = Boolean(failedUrls[img]);

            return (
              <button
                key={`${index}-${img}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`View photo ${index + 1} of ${galleryImages.length}`}
                onClick={() => goToImage(index)}
                className={cn(
                  "shrink-0 w-20 sm:w-24 aspect-[16/10] rounded-control overflow-hidden border transition-[border-color,opacity] [transition-duration:150ms] ease-oxford focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-card",
                  isActive
                    ? "border-primary ring-1 ring-primary opacity-100"
                    : "border-border opacity-70 hover:opacity-100",
                )}
              >
                {thumbFailed ? (
                  <div className="w-full h-full bg-muted flex items-center justify-center text-[10px] text-muted-foreground">
                    —
                  </div>
                ) : (
                  <img
                    src={img}
                    alt={`${title} thumbnail ${index + 1}`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedUrls((prev) => ({ ...prev, [img]: true }))
                    }
                    className="w-full h-full object-cover"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SpaceImageCarousel;