import { useEffect, useState } from "react";
import axios from "axios";
import api from "@/services/api";
import type { BookingPricePreview } from "@/types/hostPayout";

interface UsePricePreviewOptions {
  spaceId: string | undefined;
  date: string | null;
  startTime: string | null;
  endTime: string | null;
  isFullDay: boolean;
  enabled: boolean;
}

export function usePricePreview({
  spaceId,
  date,
  startTime,
  endTime,
  isFullDay,
  enabled,
}: UsePricePreviewOptions) {
  const [preview, setPreview] = useState<BookingPricePreview | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);

  const canFetch = Boolean(
    enabled && spaceId && date && startTime && endTime && endTime > startTime,
  );

  useEffect(() => {
    if (!canFetch || !spaceId || !date || !startTime || !endTime) {
      setPreview(null);
      setIsLoading(false);
      setHasError(false);
      return;
    }

    const controller = new AbortController();
    setIsLoading(true);
    setHasError(false);

    const timer = window.setTimeout(async () => {
      try {
        const { data } = await api.get<BookingPricePreview>("/Booking/PricePreview", {
          params: { spaceId, date, startTime, endTime, isFullDay },
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setPreview(data);
          setHasError(false);
          setIsLoading(false);
        }
      } catch (err) {
        if (controller.signal.aborted || axios.isCancel(err)) return;
        setPreview(null);
        setHasError(true);
        setIsLoading(false);
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [canFetch, spaceId, date, startTime, endTime, isFullDay]);

  return { preview, isLoading, hasError };
}
