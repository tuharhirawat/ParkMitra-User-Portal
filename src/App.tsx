import { useEffect, useState } from "react";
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
import Index from "./pages/Index.tsx";
import SpaceSearchDashboard from "./pages/SpaceSearchDashboard.tsx";
import SpaceDetail from "./pages/SpaceDetail.tsx";
import LoginPage from "./pages/LoginPage.tsx";
import SignupPage from "./pages/SignupPage.tsx";
import NotFound from "./pages/NotFound.tsx";
import MyBookingsPage from "./pages/MyBookingsPage.tsx";
import HostDashboard from "./pages/HostDashboard.tsx";
import ProfilePage from "./pages/ProfilePage.tsx";
import VehiclesPage from "./pages/VehiclesPage.tsx";
import ProtectedRoute from "@/components/ProtectedRoute";
import PublicRoute from "@/components/PublicRoute";
import About from "@/pages/About.jsx";
import Contact from "@/pages/Contact.jsx";
import Terms from "@/pages/Terms.tsx";
import Privacy from "@/pages/Privacy.jsx";
import HostSpaceListingsDashboard from "@/pages/HostSpaceListingsDashboard.tsx"
import AuthCallback from "./components/AuthCallback.tsx";
import AgeGate from "@/components/AgeGate.tsx";
import ConfirmAgePage from "./pages/ConfirmAgePage.tsx";

const queryClient = new QueryClient();
validateAuthConfig();

const App = () => {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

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
                <Route path="*" element={<NotFound />} />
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
