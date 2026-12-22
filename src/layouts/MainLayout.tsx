import { Suspense, useEffect } from "react";
import { Outlet, useLocation, useNavigationType } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RouteErrorBoundary from "@/components/RouteErrorBoundary";

const RouteFallback = () => (
  <div
    role="status"
    aria-label="Loading page"
    className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-10 min-h-[55vh]"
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

const MainLayout = () => {
  const location = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType === "PUSH" && location.pathname.startsWith("/space/")) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [location.pathname, navigationType]);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      <main className="flex-1 pt-[60px] md:pt-16 pb-12">
        <RouteErrorBoundary resetKey={`${location.pathname}${location.search}`}>
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </RouteErrorBoundary>
      </main>

      <Footer />
    </div>
  );
};

export default MainLayout;