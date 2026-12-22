import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import AgeGate from "@/components/AgeGate";
import Index from "@/pages/Index";

const mockAuthState = {
  user: null as { userId: string; isAdult?: boolean } | null,
  loading: true,
  signOut: vi.fn(),
  refreshUser: vi.fn(),
};

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => mockAuthState,
}));

vi.mock("@/services/api", () => ({
  default: {
    get: vi.fn().mockResolvedValue({ data: [] }),
  },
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

describe("AgeGate and Homepage regression tests", () => {
  beforeEach(() => {
    mockAuthState.user = null;
    mockAuthState.loading = true;
  });

  it("renders branded Oxford & Sand loading indicator during auth check on /", () => {
    render(
      <MemoryRouter initialEntries={["/"]}>
        <AgeGate>
          <div>Home</div>
        </AgeGate>
      </MemoryRouter>,
    );
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText(/Checking your session/i)).toBeInTheDocument();
    expect(screen.queryByText("Home")).toBeNull();
  });

  it("renders exempt routes immediately while loading", () => {
    render(
      <MemoryRouter initialEntries={["/about"]}>
        <AgeGate>
          <div>About Page</div>
        </AgeGate>
      </MemoryRouter>,
    );
    expect(screen.getByText("About Page")).toBeInTheDocument();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("redirects non-adult users to /confirm-age once loaded", () => {
    mockAuthState.loading = false;
    mockAuthState.user = { userId: "u1", isAdult: false };
    render(
      <MemoryRouter initialEntries={["/search?q=pune"]}>
        <Routes>
          <Route
            path="/search"
            element={
              <AgeGate>
                <div>Search Page</div>
              </AgeGate>
            }
          />
          <Route path="/confirm-age" element={<div>Confirm Age</div>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText("Confirm Age")).toBeInTheDocument();
  });

  it("renders complete homepage sections without console errors", () => {
    mockAuthState.loading = false;
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MotionConfig reducedMotion="user">
          <MemoryRouter initialEntries={["/"]}>
            <Index />
          </MemoryRouter>
        </MotionConfig>
      </QueryClientProvider>,
    );
    expect(screen.getByText("Park Anywhere.")).toBeInTheDocument();
    expect(screen.getByText("How It Works")).toBeInTheDocument();
    expect(screen.getByText("Why Park Mitra?")).toBeInTheDocument();
    expect(screen.getByText("Got an Empty Parking Space?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "List Your Space - It's Free" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Find Parking Now" })).toBeInTheDocument();
    expect(screen.queryByText(/India's #1/i)).toBeNull();
    expect(errorSpy).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});
