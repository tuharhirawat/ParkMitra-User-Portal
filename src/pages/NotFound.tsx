import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Car } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-[calc(100vh-72px)] bg-background flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-[440px] rounded-card border border-border bg-card p-8 text-center">
        <div className="mx-auto w-11 h-11 rounded-media bg-accent flex items-center justify-center mb-4">
          <Car className="w-5 h-5 text-primary" aria-hidden="true" />
        </div>
        <p className="font-display text-4xl font-semibold tabular-nums text-primary mb-2">
          404
        </p>
        <h1 className="font-display text-xl font-semibold text-foreground mb-2">
          Page not found
        </h1>
        <p className="text-sm text-muted-foreground mb-6 leading-relaxed">
          We couldn’t find the page you were looking for. It may have moved or no longer exists.
        </p>
        <Button asChild className="min-h-[44px] sm:min-h-[40px] rounded-control px-6">
          <Link to="/">Return to Home</Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
