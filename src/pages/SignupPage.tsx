import { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Car, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { GoogleSignIn } from "@/components/GoogleSignIn";
import { Separator } from "@/components/ui/separator";
import { getLoginRoute, isAuthProviderEnabled, hasEmailAuth } from "@/config/authConfig";
import api, { getErrorMessage } from "@/services/api";
import { useRedirectTarget } from "@/hooks/useRedirectTarget";
import { withRedirect } from "@/lib/redirect";

const signupSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(100, "Name is too long"),
    email: z.string().trim().min(1, "Email is required").email("Please enter a valid email").max(255),
    mobile: z
      .string()
      .trim()
      .min(10, "Mobile number must be at least 10 digits")
      .max(15, "Mobile number is too long")
      .regex(/^[0-9+\-\s]+$/, "Enter a valid mobile number"),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .max(72, "Password is too long")
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[0-9]/, "Include at least one number"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: "You must accept the terms & conditions" }),
    }),
    confirmAge: z.literal(true, {
      errorMap: () => ({ message: "Please confirm that you are 18 or older" }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type SignupForm = z.infer<typeof signupSchema>;

const TermsContent = () => (
  <div className="prose prose-sm dark:prose-invert max-w-none">
    <h3>Terms & Conditions</h3>
    <p>By using Park Mitra, you agree to the following terms:</p>
    <ul>
      <li>You must provide accurate information during registration.</li>
      <li>You are responsible for maintaining the security of your account.</li>
      <li>Bookings are subject to availability and the host's terms.</li>
      <li>Cancellation policies apply as stated at the time of booking.</li>
      <li>Park Mitra acts as a platform connecting parking space owners with users.</li>
      <li>We reserve the right to suspend accounts that violate our policies.</li>
    </ul>
    <h3>Privacy Policy</h3>
    <p>We collect and process your personal data to provide our services:</p>
    <ul>
      <li>Name, email, and mobile number for account management.</li>
      <li>Booking history for service improvement.</li>
      <li>Payment information is processed securely through our payment partners.</li>
      <li>We do not sell your personal data to third parties.</li>
    </ul>
    <h3>User Agreement</h3>
    <p>As a user of Park Mitra:</p>
    <ul>
      <li>You agree to use parking spaces responsibly.</li>
      <li>You must be at least 18 years old to use Park Mitra.</li>
      <li>You will vacate the space by the end of your booking period.</li>
      <li>Any damage to the parking space is your responsibility.</li>
      <li>Disputes should be reported within 24 hours of the booking.</li>
    </ul>
  </div>
);

const SignupPage = () => {
  const navigate = useNavigate();
  const redirectTo = useRedirectTarget();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const form = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", mobile: "", password: "", confirmPassword: "", acceptTerms: undefined as any, confirmAge: undefined as any },
  });

  const onSubmit = async (values: SignupForm) => {

    if (loading) return;
    setLoading(true);

    const normalizedEmail = values.email.toLowerCase();

    try {
      const response = await api.post("/Auth/Signup", {
        fullName: values.name,
        email: normalizedEmail,
        mobileNumber: values.mobile,
        password: values.password,
        isAdult: values.confirmAge,
      });

      toast.success(response.data.message || "Account created! Check your email to verify.");
      navigate(withRedirect("/login", redirectTo));
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  if (!hasEmailAuth()) {
    return <Navigate to={getLoginRoute()} replace />;
  }

  const confirmAge = form.watch("confirmAge");

  return (
    <div className="min-h-[calc(100vh-72px)] bg-background flex items-center justify-center px-4 py-10">
      <Card className="w-full max-w-[460px] rounded-card border-border bg-card">
        <CardHeader className="text-center pb-5">
          <div className="mx-auto w-11 h-11 rounded-media bg-primary flex items-center justify-center mb-3.5">
            <Car className="w-5 h-5 text-primary-foreground" aria-hidden="true" />
          </div>
          <CardTitle className="font-display text-[26px] font-semibold tracking-tight text-foreground">
            Create Account
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Join Park Mitra and start parking smarter
          </CardDescription>
        </CardHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardContent className="space-y-4">

              {hasEmailAuth() && (
                <>
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="John Doe"
                          className="min-h-[44px] rounded-control text-base sm:text-sm"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="email" render={({ field }) => (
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
                  )} />
                  <FormField control={form.control} name="mobile" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Mobile Number</FormLabel>
                      <FormControl>
                        <Input
                          type="tel"
                          placeholder="+91 9876543210"
                          className="min-h-[44px] rounded-control text-base sm:text-sm tabular-nums"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="password" render={({ field }) => (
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
                  )} />
                  <FormField control={form.control} name="confirmPassword" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Confirm Password</FormLabel>
                      <FormControl>
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••"
                          className="min-h-[44px] rounded-control text-base sm:text-sm"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="confirmAge" render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 pt-1">
                      <FormControl>
                        <Checkbox checked={field.value} onCheckedChange={field.onChange} className="mt-0.5" />
                      </FormControl>
                      <div className="space-y-1 leading-snug">
                        <FormLabel className="text-sm font-normal cursor-pointer">I confirm that I am 18 years or older</FormLabel>
                        <FormMessage />
                      </div>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="acceptTerms" render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                      <FormControl>
                        <Checkbox checked={field.value} onCheckedChange={field.onChange} className="mt-0.5" />
                      </FormControl>
                      <div className="space-y-1 leading-snug">
                        <FormLabel className="text-sm font-normal cursor-pointer">
                          I accept the{" "}
                          <Dialog>
                            <DialogTrigger asChild>
                              <button type="button" className="text-primary hover:underline font-medium">Terms & Conditions, Privacy Policy</button>
                            </DialogTrigger>
                            <DialogContent className="w-[calc(100%-1rem)] max-w-lg max-h-[80vh] rounded-dialog border border-border bg-card">
                              <DialogHeader><DialogTitle className="font-display">Terms, Privacy &amp; User Agreement</DialogTitle></DialogHeader>
                              <ScrollArea className="max-h-[60vh] pr-4"><TermsContent /></ScrollArea>
                            </DialogContent>
                          </Dialog>
                        </FormLabel>
                        <FormMessage />
                      </div>
                    </FormItem>
                  )} />
                </>
              )}
            </CardContent>
            <CardFooter className="flex flex-col gap-4">

              {hasEmailAuth() && (
                <Button type="submit" className="w-full min-h-[44px] rounded-control" disabled={loading || !confirmAge}>
                  {loading ? "Creating account..." : "Sign Up"}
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

                  <GoogleSignIn text="Continue with Google" redirectTo={redirectTo} />
                </>
              )}

              {hasEmailAuth() && (
                <p className="text-sm text-muted-foreground text-center">
                  Already have an account?{" "}
                  <Link to={withRedirect("/login", redirectTo)} className="text-primary hover:underline font-medium">Log In</Link>
                </p>
              )}
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
};

export default SignupPage;
