import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import SplashLoader from "@/components/SplashLoader";

const mockAuth = {
  user: null,
  loading: true,
  signOut: vi.fn(),
  refreshUser: vi.fn(),
};

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => mockAuth,
}));

let mockReducedMotion = false;

vi.mock("framer-motion", async () => {
  const actual = await vi.importActual<typeof import("framer-motion")>("framer-motion");
  return {
    ...actual,
    useReducedMotion: () => mockReducedMotion,
  };
});

describe("SplashLoader (ParkMitra liquid-fill & split curtain)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockAuth.loading = true;
    mockReducedMotion = false;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("renders accessible loading overlay with clipped SVG ParkMitra wordmark while auth is loading", () => {
    render(<SplashLoader />);

    const overlay = screen.getByTestId("parkmitra-splash-loader");
    expect(overlay).toHaveAttribute("role", "status");
    expect(overlay).toHaveAttribute("aria-live", "polite");
    expect(overlay).toHaveAttribute("aria-label", "Loading ParkMitra");
    expect(overlay).toHaveAttribute("data-phase", "filling");

    // Wordmark exists in SVG clipPath + outline text layers
    const matches = screen.getAllByText("ParkMitra");
    expect(matches.length).toBeGreaterThanOrEqual(2);
    expect(overlay.querySelector("clipPath")).not.toBeNull();
    expect(screen.getByText("Park · Book · Earn")).toBeInTheDocument();
  });

  it("completes fill, splits into two curtain halves with unique SVG IDs, and unmounts once app is ready", () => {
    let rafNow = 0;
    const rafSpy = vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      return window.setTimeout(() => {
        rafNow += 120;
        cb(rafNow);
      }, 16);
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => window.clearTimeout(id));

    const onComplete = vi.fn();
    const { rerender } = render(
      <SplashLoader minFillMs={300} onComplete={onComplete} />,
    );

    // Still loading: stays in filling phase even after several frames
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId("parkmitra-splash-loader")).toHaveAttribute("data-phase", "filling");
    expect(screen.queryByTestId("splash-curtain-top")).toBeNull();

    // Real auth loading finishes
    mockAuth.loading = false;
    rerender(<SplashLoader minFillMs={300} onComplete={onComplete} />);

    // Advance enough for liquid fill to hit 100% + hold beat -> entering splitting phase
    act(() => {
      vi.advanceTimersByTime(600);
    });
    act(() => {
      vi.advanceTimersByTime(250);
    });
    const splittingOverlay = screen.getByTestId("parkmitra-splash-loader");
    expect(splittingOverlay).toHaveAttribute("data-phase", "splitting");
    expect(splittingOverlay.className).toContain("pointer-events-none");
    expect(splittingOverlay).toHaveAttribute("aria-hidden", "true");

    const topCurtain = screen.getByTestId("splash-curtain-top");
    const bottomCurtain = screen.getByTestId("splash-curtain-bottom");
    expect(topCurtain).toBeInTheDocument();
    expect(bottomCurtain).toBeInTheDocument();

    // Ensure unique clipPath IDs across top and bottom halves for cross-browser safety
    const topClipId = topCurtain.querySelector("clipPath")?.getAttribute("id");
    const bottomClipId = bottomCurtain.querySelector("clipPath")?.getAttribute("id");
    expect(topClipId).toBeTruthy();
    expect(bottomClipId).toBeTruthy();
    expect(topClipId).not.toBe(bottomClipId);

    // Advance past split curtain transition -> completely unmounted
    act(() => {
      vi.advanceTimersByTime(950);
    });
    expect(screen.queryByTestId("parkmitra-splash-loader")).toBeNull();
    expect(onComplete).toHaveBeenCalledTimes(1);

    // Toggling loading back to true later must NOT re-trigger splash screen
    mockAuth.loading = true;
    rerender(<SplashLoader minFillMs={300} onComplete={onComplete} />);
    expect(screen.queryByTestId("parkmitra-splash-loader")).toBeNull();

    rafSpy.mockRestore();
  });

  it("never traps users when auth loading hangs or initial route preload rejects", async () => {
    let rafNow = 0;
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      return window.setTimeout(() => {
        rafNow += 60;
        cb(rafNow);
      }, 16);
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => window.clearTimeout(id));

    const failingPreload = Promise.reject(new Error("chunk failed"));
    render(<SplashLoader initialRouteReady={failingPreload} safetyTimeoutMs={500} minFillMs={100} />);

    // Flush rejection, then hit safety timeout -> fill -> hold -> split -> unmount
    await act(async () => {
      await Promise.resolve();
      vi.advanceTimersByTime(600);
    });
    act(() => {
      vi.advanceTimersByTime(600);
    });
    act(() => {
      vi.advanceTimersByTime(250);
    });
    act(() => {
      vi.advanceTimersByTime(950);
    });

    expect(screen.queryByTestId("parkmitra-splash-loader")).toBeNull();
  });

  it("exits cleanly and immediately when reduced motion is preferred and app is ready", () => {
    mockReducedMotion = true;
    const onComplete = vi.fn();
    const { rerender } = render(<SplashLoader onComplete={onComplete} />);

    expect(screen.getByTestId("parkmitra-splash-loader")).toBeInTheDocument();

    mockAuth.loading = false;
    rerender(<SplashLoader onComplete={onComplete} />);

    expect(screen.queryByTestId("parkmitra-splash-loader")).toBeNull();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});
