import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import NotFound from "@/pages/NotFound";
import Terms from "@/pages/Terms";
import Privacy from "@/pages/Privacy";
import About from "@/pages/About";
import Contact from "@/pages/Contact";
import ConfirmAgePage from "@/pages/ConfirmAgePage";
import AuthRequiredModal from "@/components/AuthRequiredModal";
import LoginPage from "@/pages/LoginPage";
import SignupPage from "@/pages/SignupPage";
import VehiclesPage from "@/pages/VehiclesPage";

const mockUser = {
  userId: "u-1",
  fullName: "Asha Rao",
  email: "asha@example.com",
  mobileNumber: "9876543210",
  isAdult: false,
  isHost: false,
  canChangeEmail: true,
  hasEmailProvider: true,
};

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: mockUser,
    loading: false,
    refreshUser: vi.fn().mockResolvedValue(undefined),
  }),
}));

vi.mock("@/config/authConfig", () => ({
  hasEmailAuth: () => true,
  isAuthProviderEnabled: (provider: string) => provider === "google",
  getLoginRoute: () => "/login",
}));

const mockApiGet = vi.fn();
const mockApiPost = vi.fn();
const mockApiDelete = vi.fn();

vi.mock("@/services/api", () => ({
  default: {
    defaults: { baseURL: "https://api.example.com" },
    get: (...args: unknown[]) => mockApiGet(...args),
    post: (...args: unknown[]) => mockApiPost(...args),
    delete: (...args: unknown[]) => mockApiDelete(...args),
  },
  getErrorMessage: () => "Request failed",
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

describe("Batch 8 — Account, Auth & Public Pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders NotFound with Oxford & Sand link back home", () => {
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <MemoryRouter initialEntries={["/missing-page"]}>
        <NotFound />
      </MemoryRouter>
    );

    expect(screen.getByText("404")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /return to home/i })).toHaveAttribute("href", "/");
    errSpy.mockRestore();
  });

  it("renders Terms and Privacy with original legal copy intact", () => {
    const { rerender } = render(<Terms />);
    expect(screen.getByRole("heading", { name: /terms & conditions/i })).toBeInTheDocument();
    expect(screen.getByText(/ParkMitra is a peer-to-peer parking marketplace/i)).toBeInTheDocument();
    expect(screen.getByText(/Last updated: May 2026/i)).toBeInTheDocument();

    rerender(<Privacy />);
    expect(screen.getByRole("heading", { name: /privacy policy/i })).toBeInTheDocument();
    expect(screen.getByText(/ParkMitra does not sell your personal information/i)).toBeInTheDocument();
  });

  it("renders About page editorial headings and Explore Parking action", () => {
    render(
      <MemoryRouter>
        <About />
      </MemoryRouter>
    );

    expect(
      screen.getByRole("heading", { name: /simplifying parking through community-powered spaces/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /explore parking/i })).toBeInTheDocument();
  });

  it("renders Contact page with real mailto link and business hours", () => {
    render(<Contact />);
    const mailLink = document.querySelector('a[href^="mailto:"]');
    expect(mailLink).toBeTruthy();
    expect(screen.getByText(/business hours/i)).toBeInTheDocument();
  });

  it("keeps ConfirmAgePage Continue button disabled until age checkbox is confirmed", () => {
    render(
      <MemoryRouter>
        <ConfirmAgePage />
      </MemoryRouter>
    );

    const continueBtn = screen.getByRole("button", { name: /continue/i });
    expect(continueBtn).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(continueBtn).toBeEnabled();
  });

  it("renders AuthRequiredModal with accessible description and Email/Google options", () => {
    render(
      <MemoryRouter>
        <AuthRequiredModal open onOpenChange={vi.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByRole("heading", { name: /sign in required/i })).toBeInTheDocument();
    expect(screen.getByText(/please sign in to continue/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /continue with email/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /continue with google/i })).toBeInTheDocument();
  });

  it("validates LoginPage blank submission and exposes accessible password toggle", async () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    expect(screen.getByRole("button", { name: /show password/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /log in/i }));

    await waitFor(() => {
      expect(screen.getByText(/email is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });

  it("renders SignupPage with disabled submit until age confirmed and accessible password toggle", () => {
    render(
      <MemoryRouter>
        <SignupPage />
      </MemoryRouter>
    );

    expect(screen.getByRole("button", { name: /show password/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign up/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /continue with google/i })).toBeInTheDocument();
  });

  it("renders VehiclesPage compact rows with accessible Delete button and Add Vehicle dialog", async () => {
    mockApiGet.mockResolvedValueOnce({
      data: [
        {
          id: "veh-1",
          vehicleType: "Car",
          brandModel: "Honda City",
          registrationNumber: "AP39AB1234",
        },
      ],
    });

    render(
      <MemoryRouter>
        <VehiclesPage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText("Honda City")).toBeInTheDocument();
    });
    expect(screen.getByText("AP 39 AB 1234")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /delete honda city/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /add vehicle/i }));
    expect(screen.getByRole("heading", { name: /add a vehicle/i })).toBeInTheDocument();
  });
});
