import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AnnouncementBanner from "@/components/AnnouncementBanner";
import PromotionalBannerCarousel from "@/components/PromotionalBannerCarousel";
import {
  resolveSafeBannerImageUrl,
  resolveSafeBannerLink,
} from "@/lib/bannerSafety";
import api from "@/services/api";

vi.mock("@/services/api", () => ({
  default: {
    get: vi.fn(),
  },
}));

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: null,
    loading: false,
    signOut: vi.fn(),
    refreshUser: vi.fn(),
  }),
}));

if (typeof globalThis.IntersectionObserver === "undefined") {
  globalThis.IntersectionObserver = class IntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
    root = null;
    rootMargin = "";
    thresholds = [];
  } as unknown as typeof IntersectionObserver;
}

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}

const mockedGet = vi.mocked(api.get);

function renderWithProviders(ui: React.ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

const futureIso = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
const pastIso = () => new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

describe("bannerSafety", () => {
  it("blocks unsafe linkUrl values and allows safe internal and https links", () => {
    expect(resolveSafeBannerLink("javascript:alert(1)")).toBeNull();
    expect(resolveSafeBannerLink("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(resolveSafeBannerLink("http://example.com/offer")).toBeNull();
    expect(resolveSafeBannerLink("//evil.com")).toBeNull();
    expect(resolveSafeBannerLink("/path\\evil")).toBeNull();
    expect(resolveSafeBannerLink("   ")).toBeNull();

    expect(resolveSafeBannerLink("/search?q=pune")).toEqual({
      kind: "internal",
      to: "/search?q=pune",
    });

    expect(resolveSafeBannerLink("https://dev.parkmitra.co.in/fastag")).toEqual({
      kind: "external",
      href: "https://dev.parkmitra.co.in/fastag",
    });
  });

  it("allows only https:// imageUrl values", () => {
    expect(resolveSafeBannerImageUrl("http://example.com/a.jpg")).toBeNull();
    expect(resolveSafeBannerImageUrl("javascript:alert(1)")).toBeNull();
    expect(resolveSafeBannerImageUrl("/local.jpg")).toBeNull();
    expect(resolveSafeBannerImageUrl("https://cdn.example.com/banner.jpg")).toBe(
      "https://cdn.example.com/banner.jpg",
    );
  });
});

describe("AnnouncementBanner & PromotionalBannerCarousel", () => {
  beforeEach(() => {
    sessionStorage.clear();
    mockedGet.mockReset();
  });

  it("renders nothing silently when /banners/active fails", async () => {
    mockedGet.mockRejectedValueOnce(new Error("Network error"));

    const { container } = renderWithProviders(
      <>
        <AnnouncementBanner />
        <PromotionalBannerCarousel />
      </>,
    );

    await waitFor(() => {
      expect(mockedGet).toHaveBeenCalledWith("/banners/active");
    });

    expect(container.firstChild).toBeNull();
  });

  it("renders nothing for 0 promo banners", async () => {
    mockedGet.mockResolvedValueOnce({ data: [] });

    const { container } = renderWithProviders(<PromotionalBannerCarousel />);

    await waitFor(() => {
      expect(mockedGet).toHaveBeenCalled();
    });

    expect(container.firstChild).toBeNull();
  });

  it("renders 1 centered promo card without arrows or dots and blocks javascript: links", async () => {
    mockedGet.mockResolvedValueOnce({
      data: [
        {
          id: "offer-1",
          title: "Flat 20% Off EV Charging",
          altText: "EV discount banner",
          imageUrl: "https://cdn.example.com/ev.jpg",
          linkUrl: "javascript:alert(1)",
          bannerType: "offer",
          displayOrder: 1,
          startDate: pastIso(),
          endDate: futureIso(),
        },
      ],
    });

    renderWithProviders(<PromotionalBannerCarousel />);

    const title = await screen.findByText("Flat 20% Off EV Charging");
    expect(title).toBeInTheDocument();
    expect(screen.getByText("Offer")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
    expect(
      screen.queryByRole("button", { name: /Previous offer/i }),
    ).toBeNull();
    expect(screen.queryByRole("group", { name: "Slide pagination" })).toBeNull();

    const img = screen.getByAltText("EV discount banner");
    expect(img).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(img).toHaveAttribute("loading", "eager");

    fireEvent.error(img);
    expect(screen.queryByAltText("EV discount banner")).toBeNull();
    expect(screen.getByText("Flat 20% Off EV Charging")).toBeInTheDocument();
  });

  it("renders 3 promo banners in an accessible carousel and filters expired or unknown types", async () => {
    mockedGet.mockResolvedValueOnce({
      data: [
        {
          id: "b1",
          title: "Bengaluru Fastag Entry",
          altText: null,
          imageUrl: "https://cdn.example.com/1.jpg",
          linkUrl: "/search?q=Bengaluru",
          bannerType: "offer",
          displayOrder: 1,
          startDate: pastIso(),
          endDate: futureIso(),
        },
        {
          id: "b2",
          title: "24/7 Airport Parking",
          altText: "Airport parking announcement",
          imageUrl: "https://cdn.example.com/2.jpg",
          linkUrl: "https://dev.parkmitra.co.in/airport",
          bannerType: "announcement",
          displayOrder: 2,
          startDate: pastIso(),
          endDate: futureIso(),
        },
        {
          id: "b3",
          title: "Weekend Pass Guarantee",
          altText: "Weekend pass",
          imageUrl: "https://cdn.example.com/3.jpg",
          linkUrl: null,
          bannerType: "offer",
          displayOrder: 3,
          startDate: pastIso(),
          endDate: futureIso(),
        },
        {
          id: "b-expired",
          title: "Expired Promo",
          altText: null,
          imageUrl: "https://cdn.example.com/exp.jpg",
          linkUrl: "/search",
          bannerType: "offer",
          displayOrder: 4,
          startDate: pastIso(),
          endDate: pastIso(),
        },
        {
          id: "b-unknown",
          title: "Unknown Type Promo",
          altText: null,
          imageUrl: "https://cdn.example.com/unk.jpg",
          linkUrl: "/search",
          bannerType: "popup",
          displayOrder: 5,
          startDate: pastIso(),
          endDate: futureIso(),
        },
      ],
    });

    renderWithProviders(<PromotionalBannerCarousel />);

    expect(await screen.findByText("Bengaluru Fastag Entry")).toBeInTheDocument();
    expect(screen.getByText("24/7 Airport Parking")).toBeInTheDocument();
    expect(screen.getByText("Weekend Pass Guarantee")).toBeInTheDocument();
    expect(screen.queryByText("Expired Promo")).toBeNull();
    expect(screen.queryByText("Unknown Type Promo")).toBeNull();

    const slides = screen.getAllByRole("group");
    const slideRegions = slides.filter(
      (el) => el.getAttribute("aria-roledescription") === "slide",
    );
    expect(slideRegions).toHaveLength(3);
    expect(slideRegions[0]).toHaveAttribute(
      "aria-label",
      "1 of 3: Bengaluru Fastag Entry",
    );

    const externalLink = screen.getByRole("link", {
      name: /24\/7 Airport Parking/i,
    });
    expect(externalLink).toHaveAttribute(
      "href",
      "https://dev.parkmitra.co.in/airport",
    );
    expect(externalLink).toHaveAttribute("rel", "noopener noreferrer");
    expect(externalLink).toHaveAttribute("target", "_blank");

    expect(
      screen.getByRole("button", { name: "Previous offer or announcement" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Next offer or announcement" }),
    ).toBeInTheDocument();
  });

  it("shows maintenance banners in order, persists dismissal per banner id, and reveals the next", async () => {
    mockedGet.mockResolvedValueOnce({
      data: [
        {
          id: "maint-1",
          title: "Scheduled maintenance Sunday 2-3 AM IST",
          altText: null,
          imageUrl: null,
          linkUrl: "/contact",
          bannerType: "maintenance",
          displayOrder: 1,
          startDate: pastIso(),
          endDate: futureIso(),
        },
        {
          id: "maint-2",
          title: "UPI gateway upgrade tonight",
          altText: null,
          imageUrl: null,
          linkUrl: "javascript:alert(1)",
          bannerType: "maintenance",
          displayOrder: 2,
          startDate: pastIso(),
          endDate: futureIso(),
        },
      ],
    });

    renderWithProviders(<AnnouncementBanner />);

    expect(
      await screen.findByText("Scheduled maintenance Sunday 2-3 AM IST"),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    expect(screen.getByRole("link", { name: /Learn more/i })).toHaveAttribute(
      "href",
      "/contact",
    );

    fireEvent.click(screen.getByRole("button", { name: "Dismiss notice" }));

    expect(sessionStorage.getItem("banner-dismissed-guest-maint-1")).toBe(
      "true",
    );
    expect(
      await screen.findByText("UPI gateway upgrade tonight"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Learn more/i })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Dismiss notice" }));
    expect(sessionStorage.getItem("banner-dismissed-guest-maint-2")).toBe(
      "true",
    );
    expect(screen.queryByRole("status")).toBeNull();
  });
});
