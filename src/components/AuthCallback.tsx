import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { getLoginRoute } from "@/config/authConfig";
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

  return <div>Signing you in...</div>;
}