import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "@/services/api";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import ErrorNotice from "@/components/ui/ErrorNotice";
import PayoutAccountForm from "@/components/host/payouts/PayoutAccountForm";
import { useSaveHostPayoutAccount } from "@/hooks/useHostPayout";
import type { UpsertHostPayoutAccountRequest } from "@/types/hostPayout";
import { toast } from "sonner";
import {
  Loader2,
  IndianRupee,
  Shield,
  Users,
  Scale,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";

interface HostOnboardingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type OnboardingStep = "terms" | "payout";

const HostOnboardingModal = ({
  open,
  onOpenChange,
}: HostOnboardingModalProps) => {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const savePayoutAccount = useSaveHostPayoutAccount();

  const [step, setStep] = useState<OnboardingStep>("terms");
  const [accepted, setAccepted] = useState(false);
  const [payoutSaved, setPayoutSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setStep("terms");
      setAccepted(false);
      setPayoutSaved(false);
      setSaving(false);
      setServerError(null);
    }
  }, [open]);

  const activateHostAccount = async () => {
    setSaving(true);
    setServerError(null);

    try {
      const response = await api.post("/Host/BecomeHost");
      const dataErrorCode = response.data?.errorCode || response.data?.error;
      if (response.data?.success === false || dataErrorCode === "PAYOUT_ACCOUNT_REQUIRED") {
        if (dataErrorCode === "PAYOUT_ACCOUNT_REQUIRED") {
          setPayoutSaved(false);
          setStep("payout");
        }
        setServerError(response.data?.message || "Failed to activate host account. Please try again.");
        return;
      }

      toast.success(response.data?.message || "Host account activated!");
      await refreshUser();
      onOpenChange(false);
      navigate("/host/host-listing");
    } catch (error: unknown) {
      const data = (error as { response?: { data?: { errorCode?: string; error?: string; message?: string } } })?.response?.data;
      if ((data?.errorCode || data?.error) === "PAYOUT_ACCOUNT_REQUIRED") {
        setPayoutSaved(false);
        setStep("payout");
      }
      setServerError(data?.message || "Failed to activate host account. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleSavePayoutAndBecomeHost = async (
    payload: UpsertHostPayoutAccountRequest,
  ) => {
    if (!user) return;

    setSaving(true);
    setServerError(null);

    try {
      await savePayoutAccount.mutateAsync(payload);
      setPayoutSaved(true);
    } catch (error: unknown) {
      const msg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setServerError(msg || "Failed to save payout details. Please try again.");
      setSaving(false);
      return;
    }

    await activateHostAccount();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-1rem)] max-w-lg rounded-2xl p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-display">
            {step === "terms"
              ? "Become a Host on Park Mitra"
              : "Where should we pay you?"}
          </DialogTitle>
          <DialogDescription>
            {step === "terms"
              ? "Step 1 of 2 — Review host responsibilities and platform commission"
              : "Step 2 of 2 — Add your bank account and PAN for host payouts"}
          </DialogDescription>
        </DialogHeader>

        {step === "terms" ? (
          <>
            <ScrollArea className="max-h-[60vh] pr-3 sm:pr-4">
              <div className="space-y-4 sm:space-y-5">
                <div className="bg-primary/5 rounded-xl p-4 space-y-2.5">
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-primary" aria-hidden="true" />
                    Earning Opportunity
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    List your unused parking space and earn money whenever someone books it.
                    Set your own prices and availability. Many hosts earn ₹5,000–₹20,000/month.
                  </p>
                </div>

                <div className="bg-primary/5 rounded-xl p-4 space-y-2.5">
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    <Shield className="w-4 h-4 text-primary" aria-hidden="true" />
                    Host Responsibilities
                  </h3>
                  <ul className="text-sm text-muted-foreground space-y-1.5 list-disc list-inside">
                    <li>Keep your parking space accessible during booked times</li>
                    <li>Maintain cleanliness and safety of the space</li>
                    <li>Accurately represent your space in listings (photos, features)</li>
                    <li>Respond to bookings in a timely manner</li>
                    <li>Report any issues or disputes within 24 hours</li>
                  </ul>
                </div>

                <div className="bg-primary/5 rounded-xl p-4 space-y-2.5">
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    <Scale className="w-4 h-4 text-primary" aria-hidden="true" />
                    Legal &amp; Commission
                  </h3>
                  <ul className="text-sm text-muted-foreground space-y-1.5 list-disc list-inside">
                    <li>You must have legal right to rent the parking space</li>
                    <li>You are responsible for local regulations and permits</li>
                    <li>
                      Park Mitra charges a <strong>20% platform commission</strong> on each booking
                    </li>
                    <li>Payouts are processed after booking completion</li>
                  </ul>
                </div>

                <div className="bg-primary/5 rounded-xl p-4 space-y-2.5">
                  <h3 className="font-semibold text-foreground flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" aria-hidden="true" />
                    How It Works
                  </h3>
                  <ol className="text-sm text-muted-foreground space-y-2 list-decimal list-inside">
                    <li>Accept terms and add your payout details</li>
                    <li>
                      Create your parking space listing with photos, pricing and slot details
                    </li>
                    <li>
                      Your listing will initially be submitted for{" "}
                      <span className="font-medium text-amber-600 dark:text-amber-400">
                        review
                      </span>
                      .
                    </li>
                    <li>
                      Park Mitra verifies listing details, photos and policy compliance before approval
                    </li>
                    <li>
                      Once approved, your space becomes live and users can start booking it
                    </li>
                    <li>
                      If rejected, you will see the rejection reason and can update your listing and reapply
                    </li>
                    <li>
                      Track bookings, earnings and payouts from your Host Dashboard
                    </li>
                  </ol>
                </div>

                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                  <p className="text-sm text-amber-900 dark:text-amber-200">
                    Listings do not go live immediately. Every parking space is reviewed for safety, accuracy and platform compliance before approval.
                  </p>
                </div>

                <div className="border-t border-border pt-4">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <Checkbox
                      checked={accepted}
                      onCheckedChange={(v) => setAccepted(v === true)}
                      className="mt-0.5 h-5 w-5"
                    />
                    <span className="text-sm text-foreground">
                      I accept all terms, conditions, host responsibilities, and the 20% platform commission. I confirm I have the legal right to list my parking space.
                    </span>
                  </label>
                </div>
              </div>
            </ScrollArea>

            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                className="sm:flex-1 min-h-[44px]"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="sm:flex-1 min-h-[44px]"
                disabled={!accepted}
                onClick={() => {
                  setServerError(null);
                  setStep("payout");
                }}
              >
                Continue
              </Button>
            </div>
          </>
        ) : (
          <ScrollArea className="max-h-[75vh] pr-2">
            {payoutSaved ? (
              <div className="space-y-4 py-2">
                <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex items-start gap-3">
                  <CheckCircle2
                    className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="text-sm">
                    <p className="font-medium text-foreground">
                      Your payout details are saved
                    </p>
                    <p className="text-muted-foreground mt-0.5">
                      Host activation did not complete yet. Retry activating your host account below without re-entering your bank or PAN details.
                    </p>
                  </div>
                </div>

                {serverError && (
                  <div role="alert" aria-live="assertive">
                    <ErrorNotice message={serverError} />
                  </div>
                )}

                <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setPayoutSaved(false);
                      setServerError(null);
                    }}
                    disabled={saving}
                    className="sm:flex-1 min-h-[44px]"
                  >
                    Re-enter details
                  </Button>
                  <Button
                    type="button"
                    onClick={activateHostAccount}
                    disabled={saving}
                    className="sm:flex-1 min-h-[44px]"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                        Activating...
                      </>
                    ) : (
                      "Retry Host Activation"
                    )}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setServerError(null);
                    setStep("terms");
                  }}
                  disabled={saving}
                  className="min-h-[44px] -ml-2 gap-1.5 text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  Back to terms
                </Button>

                {open && (
                  <PayoutAccountForm
                    mode="onboarding"
                    isSubmitting={saving}
                    serverError={serverError}
                    onSubmit={handleSavePayoutAndBecomeHost}
                    onCancel={() => onOpenChange(false)}
                    submitLabel="Become a Host"
                    onFieldChange={() => {
                      if (serverError) setServerError(null);
                    }}
                  />
                )}
              </div>
            )}
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default HostOnboardingModal;
