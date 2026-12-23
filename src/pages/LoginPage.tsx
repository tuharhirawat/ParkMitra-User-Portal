import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams, Navigate } from "react-router-dom";
import api, { getErrorMessage } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import ErrorNotice from "@/components/ui/ErrorNotice";
import { Car, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { GoogleSignIn } from "@/components/GoogleSignIn";
import { Separator } from "@/components/ui/separator";
import { hasEmailAuth, isAuthProviderEnabled, getLoginRoute } from "@/config/authConfig";
import { useAuth } from "@/hooks/use-auth";
import { useRedirectTarget } from "@/hooks/useRedirectTarget";
import { withRedirect } from "@/lib/redirect";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Please enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { refreshUser } = useAuth();
  const redirectTo = useRedirectTarget();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(() => {
    const stateError = (location.state as { authError?: unknown } | null)?.authError;
    return typeof stateError === "string" && stateError.trim() ? stateError.trim() : null;
  });

  useEffect(() => {
    const stateError = (location.state as { authError?: unknown } | null)?.authError;
    if (typeof stateError === "string" && stateError.trim()) {
      setLoginError(stateError.trim());
    }
  }, [location.state]);

  useEffect(() => {
    const urlError = (
      searchParams.get("message") ||
      searchParams.get("errorMessage") ||
      searchParams.get("error_description") ||
      searchParams.get("error") ||
      ""
    ).trim();

    if (urlError) {
      setLoginError(urlError);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("message");
      nextParams.delete("errorMessage");
      nextParams.delete("error_description");
      nextParams.delete("error");
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginForm) => {
    setLoading(true);
    setLoginError(null);
    try {
      await api.post("/Auth/Login", {
        email: values.email,
        password: values.password,
      });

      await refreshUser();

      toast.success("Logged in successfully!");
      navigate(redirectTo ?? "/", { replace: true });
    } catch (error: unknown) {
      setLoginError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  if ( !hasEmailAuth() ) {
    return <Navigate to={getLoginRoute()} replace />;
  }

  return (
    <div className="min-h-[calc(100vh-72px)] bg-background flex items-center justify-center px-4 py-10">
      <Card className="w-full max-w-[440px] rounded-card border-border bg-card">
        <CardHeader className="text-center pb-5">
          <div className="mx-auto w-11 h-11 rounded-media bg-primary flex items-center justify-center mb-3.5">
            <Car className="w-5 h-5 text-primary-foreground" aria-hidden="true" />
          </div>
          <CardTitle className="font-display text-[26px] font-semibold tracking-tight text-foreground">
            Welcome Back
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Log in to your Park Mitra account
          </CardDescription>
        </CardHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-4">
              {loginError && (
                <div role="alert" aria-live="assertive">
                  <ErrorNotice message={loginError} />
                </div>
              )}
              {hasEmailAuth() && (
                <>
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="you@example.com"
                            className="min-h-[44px] rounded-control text-base sm:text-sm"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input
                              type={showPassword ? "text" : "password"}
                              placeholder="••••••••"
                              className="min-h-[44px] pr-12 rounded-control text-base sm:text-sm"
                              {...field}
                            />
                            <button
                              type="button"
                              aria-label={showPassword ? "Hide password" : "Show password"}
                              className="absolute right-0.5 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-control text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              onClick={() => setShowPassword(!showPassword)}
                            >
                              {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                            </button>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              )}
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
              {hasEmailAuth() && (
                <Button type="submit" className="w-full min-h-[44px] rounded-control" disabled={loading}>
                  {loading ? "Logging in..." : "Log In"}
                </Button>
              )}

              {isAuthProviderEnabled("google") && (
                <>
                  {hasEmailAuth() && (
                    <div className="relative w-full py-1">
                      <div className="absolute inset-0 flex items-center">
                        <Separator className="w-full" />
                      </div>

                      <div className="relative flex justify-center text-xs uppercase tracking-wide">
                        <span className="bg-card px-2.5 text-muted-foreground">
                          Or continue with
                        </span>
                      </div>
                    </div>
                  )}

                  <GoogleSignIn
                    text="Continue with Google"
                    redirectTo={redirectTo}
                  />
                </>
              )}

              {hasEmailAuth() && (
                <p className="text-sm text-muted-foreground text-center">
                  Don't have an account?{" "}
                  <Link to={withRedirect("/signup", redirectTo)} className="text-primary hover:underline font-medium">
                    Sign Up
                  </Link>
                </p>
              )}
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
};

export default LoginPage;
