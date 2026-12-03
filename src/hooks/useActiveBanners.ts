import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "@/services/api";
import { isValidBannerType, type BannerType } from "@/lib/bannerSafety";

export interface ActiveBanner {
  id: string;
  title: string;
  altText: string | null;
  imageUrl: string | null;
  linkUrl: string | null;
  bannerType: BannerType;
  displayOrder: number;
  startDate: string;
  endDate: string;
}

const REFRESH_INTERVAL_MS = 30_000;

export function useActiveBanners() {
  const [now, setNow] = useState<number>(() => Date.now());

  useEffect(() => {
    const updateNow = () => setNow(Date.now());
    let intervalId: number | null = null;

    const startTimer = () => {
      if (intervalId !== null) return;
      intervalId = window.setInterval(updateNow, REFRESH_INTERVAL_MS);
    };

    const stopTimer = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        updateNow();
        startTimer();
      } else {
        stopTimer();
      }
    };

    if (document.visibilityState === "visible") {
      startTimer();
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      stopTimer();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const query = useQuery<ActiveBanner[]>({
    queryKey: ["active-banners"],
    queryFn: async () => {
      try {
        const { data } = await api.get<unknown>("/banners/active");
        if (!Array.isArray(data)) {
          return [];
        }

        return data.filter((item): item is ActiveBanner => {
          if (!item || typeof item !== "object") return false;
          const record = item as Record<string, unknown>;
          return (
            typeof record.id === "string" &&
            record.id.trim().length > 0 &&
            typeof record.title === "string" &&
            record.title.trim().length > 0 &&
            isValidBannerType(record.bannerType) &&
            typeof record.startDate === "string" &&
            typeof record.endDate === "string"
          );
        });
      } catch {
        return [];
      }
    },
    staleTime: 2 * 60_000,
    retry: 1,
    refetchOnWindowFocus: true,
  });

  const { maintenanceBanners, promoBanners } = useMemo(() => {
    const raw = query.data ?? [];
    const active = raw.filter((banner) => {
      const startMs = Date.parse(banner.startDate);
      const endMs = Date.parse(banner.endDate);
      if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
        return false;
      }
      return now >= startMs && now <= endMs;
    });

    const maintenance: ActiveBanner[] = [];
    const promo: ActiveBanner[] = [];

    for (const banner of active) {
      if (banner.bannerType === "maintenance") {
        maintenance.push(banner);
      } else {
        promo.push(banner);
      }
    }

    return {
      maintenanceBanners: maintenance,
      promoBanners: promo,
    };
  }, [query.data, now]);

  return {
    maintenanceBanners,
    promoBanners,
    isLoading: query.isLoading,
  };
}
