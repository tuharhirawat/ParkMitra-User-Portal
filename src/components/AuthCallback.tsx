import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { getLoginRoute } from "@/config/authConfig";
import { Car, Loader2 } from "lucide-react";
import { isSafeRedirect, withRedirect } from "@/lib/redirect";

export default function AuthCallback() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const callbackError = (
    searchParams.get("message") ||
    searchParams.get("errorMessage") ||
    searchParams.get("error_description") ||
    searchParams.get("error") ||
    ""
  ).trim();

  useEffect(() => {
    if (callbackError) {
      navigate(getLoginRoute(), {
        replace: true,
        state: { authError: callbackError },
      });
      return;
    }

    if (loading) return;

    if (!user) {
      navigate(getLoginRoute(), { replace: true });
      return;
    }

    const raw = searchParams.get("redirectTo");
    const redirectTo = isSafeRedirect(raw) ? raw : undefined;

    if (!user.isAdult) {
      navigate(withRedirect("/confirm-age", redirectTo), { replace: true });
    } else {
      navigate(redirectTo ?? "/", { replace: true });
    }
  }, [loading, user, navigate, searchParams, callbackError]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[calc(100vh-72px)] bg-background text-foreground flex flex-col items-center justify-center gap-4 px-4"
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
        <span>Signing you in...</span>
      </div>
    </div>
  );
}