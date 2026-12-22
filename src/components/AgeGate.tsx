import { Navigate, useLocation } from "react-router-dom";
import { Car, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { withRedirect } from "@/lib/redirect";

const EXEMPT_PATHS = ["/confirm-age", "/auth/callback", "/terms", "/privacy", "/about", "/contact"];

const AgeGate = ({ children }: { children: JSX.Element }) => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const exempt = EXEMPT_PATHS.includes(location.pathname);

  if (loading && !exempt) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center gap-4 px-4"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-control bg-primary flex items-center justify-center shrink-0">
            <Car className="w-5 h-5 text-primary-foreground" aria-hidden="true" />
          </div>
          <span className="font-display text-xl font-semibold tracking-tight text-foreground">
            Park <span className="text-primary">Mitra</span>
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2
            className="w-4 h-4 animate-spin motion-reduce:animate-none text-primary"
            aria-hidden="true"
          />
          <span>Checking your session...</span>
        </div>
      </div>
    );
  }

  if (!loading && user && !user.isAdult && !exempt) {
    return (
      <Navigate
        to={withRedirect("/confirm-age", location.pathname + location.search)}
        replace
      />
    );
  }

  return children;
};

export default AgeGate;