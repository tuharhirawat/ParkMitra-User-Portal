import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Car } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { useRedirectTarget } from "@/hooks/useRedirectTarget";

const ConfirmAgePage = () => {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const redirectTo = useRedirectTarget();
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);

  if (user?.isAdult) return <Navigate to={redirectTo ?? "/"} replace />;

  const submit = async () => {
    setLoading(true);
    try {
      await api.post("/Auth/ConfirmAdult", { confirmed });
      await refreshUser();
      navigate(redirectTo ?? "/", { replace: true });
    } catch (e: unknown) {
      toast.error(getErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const cancel = async () => {
    try { await api.post("/Auth/Logout"); } catch { }
    window.location.href = "/";
  };

  return (
    <div className="min-h-[calc(100vh-72px)] bg-background flex items-center justify-center px-4 py-10">
      <Card className="w-full max-w-[440px] rounded-card border-border bg-card">
        <CardHeader className="text-center pb-5">
          <div className="mx-auto w-11 h-11 rounded-media bg-primary flex items-center justify-center mb-3.5">
            <Car className="w-5 h-5 text-primary-foreground" aria-hidden="true" />
          </div>
          <CardTitle className="font-display text-[26px] font-semibold tracking-tight text-foreground">
            One last step
          </CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Park Mitra is for users aged 18 and over.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <label className="flex items-center justify-center gap-3 min-h-[44px] px-3 rounded-control border border-border bg-secondary/40 text-sm text-foreground cursor-pointer">
            <Checkbox checked={confirmed} onCheckedChange={(v) => setConfirmed(v === true)} />
            I confirm that I am 18 years or older
          </label>
        </CardContent>
        <CardFooter className="flex flex-col gap-2.5">
          <Button className="w-full min-h-[44px] rounded-control" disabled={!confirmed || loading} onClick={submit}>
            Continue
          </Button>
          <Button variant="ghost" className="w-full min-h-[44px] rounded-control" onClick={cancel}>
            Cancel
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ConfirmAgePage;