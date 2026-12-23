import { Suspense, lazy, useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/hooks/use-theme";
import { AuthProvider } from "@/hooks/use-auth";
import { hasEmailAuth, validateAuthConfig } from "./config/authConfig.ts";
import MainLayout from "@/layouts/MainLayout.tsx";
import ProtectedRoute from "@/components/ProtectedRoute";
import PublicRoute from "@/components/PublicRoute";
import AgeGate from "@/components/AgeGate.tsx";
import RouteErrorBoundary from "@/components/RouteErrorBoundary.tsx";
import SplashLoader from "@/components/SplashLoader.tsx";

const loadIndex = () => import("./pages/Index.tsx");
const loadSpaceSearchDashboard = () => import("./pages/SpaceSearchDashboard.tsx");
const loadSpaceDetail = () => import("./pages/SpaceDetail.tsx");
const loadLoginPage = () => import("./pages/LoginPage.tsx");
const loadSignupPage = () => import("./pages/SignupPage.tsx");
const loadNotFound = () => import("./pages/NotFound.tsx");
const loadMyBookingsPage = () => import("./pages/MyBookingsPage.tsx");
const loadHostDashboard = () => import("./pages/HostDashboard.tsx");
const loadProfilePage = () => import("./pages/ProfilePage.tsx");
const loadVehiclesPage = () => import("./pages/VehiclesPage.tsx");
const loadAbout = () => import("@/pages/About.jsx");
const loadContact = () => import("@/pages/Contact.jsx");
const loadTerms = () => import("@/pages/Terms.tsx");
const loadPrivacy = () => import("@/pages/Privacy.jsx");
const loadHostSpaceListingsDashboard = () => import("@/pages/HostSpaceListingsDashboard.tsx");
const loadAuthCallback = () => import("./components/AuthCallback.tsx");
const loadConfirmAgePage = () => import("./pages/ConfirmAgePage.tsx");

const Index = lazy(loadIndex);
const SpaceSearchDashboard = lazy(loadSpaceSearchDashboard);
const SpaceDetail = lazy(loadSpaceDetail);
const LoginPage = lazy(loadLoginPage);
const SignupPage = lazy(loadSignupPage);
const NotFound = lazy(loadNotFound);
const MyBookingsPage = lazy(loadMyBookingsPage);
const HostDashboard = lazy(loadHostDashboard);
const ProfilePage = lazy(loadProfilePage);
const VehiclesPage = lazy(loadVehiclesPage);
const About = lazy(loadAbout);
const Contact = lazy(loadContact);
const Terms = lazy(loadTerms);
const Privacy = lazy(loadPrivacy);
const HostSpaceListingsDashboard = lazy(loadHostSpaceListingsDashboard);
const AuthCallback = lazy(loadAuthCallback);
const ConfirmAgePage = lazy(loadConfirmAgePage);

const preloadInitialRoute = (pathname: string): Promise<unknown> => {
  if (pathname === "/") return loadIndex();
  if (pathname.startsWith("/search")) return loadSpaceSearchDashboard();
  if (pathname.startsWith("/space/")) return loadSpaceDetail();
  if (pathname === "/my-bookings") return loadMyBookingsPage();
  if (pathname === "/host/dashboard") return loadHostDashboard();
  if (pathname === "/host/host-listing") return loadHostSpaceListingsDashboard();
  if (pathname === "/profile") return loadProfilePage();
  if (pathname === "/vehicles") return loadVehiclesPage();
  if (pathname === "/login") return loadLoginPage();
  if (pathname === "/signup") return loadSignupPage();
  if (pathname === "/about") return loadAbout();
  if (pathname === "/contact") return loadContact();
  if (pathname === "/terms") return loadTerms();
  if (pathname === "/privacy") return loadPrivacy();
  if (pathname === "/auth/callback") return loadAuthCallback();
  if (pathname === "/confirm-age") return loadConfirmAgePage();
  return loadNotFound();
};

const preloadInitialAssets = (pathname: string): Promise<unknown> => {
  const fontsReady =
    typeof document !== "undefined" && "fonts" in document
      ? Promise.race([
          document.fonts.ready.catch(() => undefined),
          new Promise<void>((resolve) => window.setTimeout(resolve, 450)),
        ])
      : Promise.resolve();

  return Promise.allSettled([preloadInitialRoute(pathname), fontsReady]);
};

const queryClient = new QueryClient();
validateAuthConfig();

const RouteFallback = () => (
  <div
    role="status"
    aria-label="Loading page"
    className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-12 min-h-[60vh]"
  >
    <div className="space-y-4">
      <div className="h-8 w-48 rounded-control skeleton-shimmer" />
      <div className="h-4 w-72 max-w-full rounded-control skeleton-shimmer" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 pt-4">
        <div className="h-64 rounded-card skeleton-shimmer" />
        <div className="h-64 rounded-card skeleton-shimmer" />
        <div className="h-64 rounded-card skeleton-shimmer hidden lg:block" />
      </div>
    </div>
  </div>
);

const App = () => {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [initialRouteReady] = useState<Promise<unknown>>(() =>
    preloadInitialAssets(typeof window !== "undefined" ? window.location.pathname : "/"),
  );

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", onQuotaExceeded);
    return () => window.removeEventListener("gmp-quota-exceeded", onQuotaExceeded);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <MotionConfig reducedMotion="user">
          <TooltipProvider>
            <Toaster />
            <Sonner />
          {mapsQuotaExceeded && (
            <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
              <span>
                Google Maps Platform quota reached. If you are the app owner, visit{" "}
                <a
                  href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold text-amber-950 hover:text-amber-800"
                >
                  maps developer site
                </a>{" "}
                for instructions to update your account.
              </span>
            </div>
          )}
          <BrowserRouter>
            <AuthProvider>
              <SplashLoader initialRouteReady={initialRouteReady} />
              <AgeGate>
                <Routes>
                  <Route element={<MainLayout />}>
                    <Route path="/" element={<Index />} />
                    <Route path="/search" element={<SpaceSearchDashboard />} />
                    <Route path="/space/:id" element={<SpaceDetail />} />
                    <Route path="/auth/callback" element={<AuthCallback />} />
                    <Route
                      path="/host/host-listing"
                      element={
                        <ProtectedRoute>
                          <HostSpaceListingsDashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/my-bookings"
                      element={
                        <ProtectedRoute>
                          <MyBookingsPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/host/dashboard"
                      element={
                        <ProtectedRoute>
                          <HostDashboard />
                        </ProtectedRoute>
                      }
                    />
                    {hasEmailAuth() && (
                      <Route
                        path="/profile"
                        element={
                          <ProtectedRoute>
                            <ProfilePage />
                          </ProtectedRoute>
                        }
                      />
                    )}
                    <Route
                      path="/vehicles"
                      element={
                        <ProtectedRoute>
                          <VehiclesPage />
                        </ProtectedRoute>
                      }
                    />
                    {hasEmailAuth() && (
                      <>
                        <Route
                          path="/login"
                          element={
                            <PublicRoute>
                              <LoginPage />
                            </PublicRoute>
                          }
                        />

                        <Route
                          path="/signup"
                          element={
                            <PublicRoute>
                              <SignupPage />
                            </PublicRoute>
                          }
                        />
                      </>
                    )}
                    <Route
                      path="/confirm-age"
                      element={
                        <ProtectedRoute>
                          <ConfirmAgePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/about" element={<About />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/terms" element={<Terms />} />
                    <Route path="/privacy" element={<Privacy />} />
                  </Route>
                  <Route
                    path="*"
                    element={
                      <RouteErrorBoundary>
                        <Suspense fallback={<RouteFallback />}>
                          <NotFound />
                        </Suspense>
                      </RouteErrorBoundary>
                    }
                  />
                </Routes>
              </AgeGate>
            </AuthProvider>
          </BrowserRouter>
          </TooltipProvider>
        </MotionConfig>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
