import { useEffect, useId, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import ErrorNotice from "@/components/ui/ErrorNotice";
import type { HostPayoutAccount, UpsertHostPayoutAccountRequest } from "@/types/hostPayout";

const ACCOUNT_NUMBER_REGEX = /^\d{9,18}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const UPI_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

interface FormValues {
  accountHolder: string;
  accountNumber: string;
  confirmAccountNumber: string;
  ifsc: string;
  upiId: string;
  pan: string;
  confirmPan: string;
  consent: boolean;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

function validatePayoutValues(v: FormValues, isEdit: boolean, requireConsent: boolean): FormErrors {
  const err: FormErrors = {};
  const holder = v.accountHolder.trim();
  if (holder.length < 2 || holder.length > 100) err.accountHolder = "Account holder name must be 2 to 100 characters.";

  const acc = v.accountNumber.trim();
  const confirmAcc = v.confirmAccountNumber.trim();
  if (!isEdit && !acc) err.accountNumber = "Bank account number is required.";
  else if (acc && !ACCOUNT_NUMBER_REGEX.test(acc)) err.accountNumber = "Enter a valid 9 to 18 digit account number.";
  if ((!isEdit || acc) && (acc || confirmAcc)) {
    if (!confirmAcc) err.confirmAccountNumber = "Please re-enter your bank account number.";
    else if (confirmAcc !== acc) err.confirmAccountNumber = "Account numbers do not match.";
  }

  const ifsc = v.ifsc.trim().toUpperCase();
  if (!ifsc) err.ifsc = "IFSC code is required.";
  else if (!IFSC_REGEX.test(ifsc)) err.ifsc = "Enter a valid 11-character IFSC (e.g., HDFC0001234).";

  const upi = v.upiId.trim();
  if (upi && !UPI_REGEX.test(upi)) err.upiId = "Enter a valid UPI ID (e.g., name@bank).";

  const pan = v.pan.trim().toUpperCase();
  const confirmPan = v.confirmPan.trim().toUpperCase();
  if (!isEdit && !pan) err.pan = "PAN is required.";
  else if (pan && !PAN_REGEX.test(pan)) err.pan = "Enter a valid 10-character PAN (e.g., ABCDE1234F).";
  if (isEdit && pan) {
    if (!confirmPan) err.confirmPan = "Please re-enter your PAN to confirm.";
    else if (confirmPan !== pan) err.confirmPan = "PAN entries do not match.";
  }

  if (requireConsent && !v.consent) err.consent = "Please confirm the declaration to continue.";
  return err;
}

interface PayoutAccountFormProps {
  existingAccount?: HostPayoutAccount | null;
  mode: "onboarding" | "dashboard";
  isSubmitting: boolean;
  serverError: string | null;
  onSubmit: (payload: UpsertHostPayoutAccountRequest) => Promise<void>;
  onCancel?: () => void;
  submitLabel?: string;
  onFieldChange?: () => void;
}

const EMPTY_VALUES: FormValues = {
  accountHolder: "",
  accountNumber: "",
  confirmAccountNumber: "",
  ifsc: "",
  upiId: "",
  pan: "",
  confirmPan: "",
  consent: false,
};

const PayoutAccountForm = ({
  existingAccount,
  mode,
  isSubmitting,
  serverError,
  onSubmit,
  onCancel,
  submitLabel,
  onFieldChange,
}: PayoutAccountFormProps) => {
  const isEdit = Boolean(existingAccount?.hasAccount);
  const requireConsent = mode === "onboarding";
  const formId = useId();
  const [values, setValues] = useState<FormValues>(() => ({
    ...EMPTY_VALUES,
    accountHolder: existingAccount?.accountHolder ?? "",
    ifsc: existingAccount?.ifsc ?? "",
    upiId: existingAccount?.upiId ?? "",
  }));
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    setValues((prev) => ({
      ...prev,
      accountHolder: existingAccount?.accountHolder ?? prev.accountHolder,
      ifsc: existingAccount?.ifsc ?? prev.ifsc,
      upiId: existingAccount?.upiId ?? prev.upiId,
    }));
  }, [existingAccount?.accountHolder, existingAccount?.ifsc, existingAccount?.upiId]);

  // Never store account numbers or PAN in the browser after the form closes.
  useEffect(() => () => { setValues(EMPTY_VALUES); setErrors({}); }, []);

  const setField = <K extends keyof FormValues>(key: K, val: FormValues[K]) => {
    setValues((prev) => ({
      ...prev,
      [key]: val,
      ...(key === "accountNumber" && !String(val).trim() ? { confirmAccountNumber: "" } : {}),
      ...(key === "pan" && !String(val).trim() ? { confirmPan: "" } : {}),
    }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    onFieldChange?.();
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validatePayoutValues(values, isEdit, requireConsent);
    if (Object.keys(nextErrors).length > 0) return setErrors(nextErrors);
    await onSubmit({
      accountHolder: values.accountHolder.trim(),
      ifsc: values.ifsc.trim().toUpperCase(),
      ...(values.accountNumber.trim() ? { accountNumber: values.accountNumber.trim() } : {}),
      ...(values.pan.trim() ? { pan: values.pan.trim().toUpperCase() } : {}),
      ...(values.upiId.trim() ? { upiId: values.upiId.trim() } : {}),
    });
  };

  const id = (name: string) => `${formId}-${name}`;
  const errId = (name: string) => `${formId}-${name}-err`;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {serverError && <div role="alert" aria-live="assertive"><ErrorNotice message={serverError} /></div>}

      <div className="space-y-1.5">
        <Label htmlFor={id("holder")}>Account holder name</Label>
        <Input id={id("holder")} type="text" autoComplete="off" spellCheck={false} maxLength={100}
          placeholder="Full name as on bank account" value={values.accountHolder}
          onChange={(e) => setField("accountHolder", e.target.value)} disabled={isSubmitting}
          aria-describedby={errors.accountHolder ? errId("holder") : undefined} className="min-h-[44px]" />
        {errors.accountHolder && <p id={errId("holder")} className="text-xs text-destructive">{errors.accountHolder}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={id("acc")}>Bank account number</Label>
        <Input id={id("acc")} type="text" inputMode="numeric" autoComplete="off" spellCheck={false} maxLength={18}
          placeholder={isEdit ? "Enter new account number to replace" : "9 to 18 digits"} value={values.accountNumber}
          onChange={(e) => setField("accountNumber", e.target.value.replace(/\D/g, ""))} disabled={isSubmitting}
          aria-describedby={[isEdit ? id("acc-help") : "", errors.accountNumber ? errId("acc") : ""].filter(Boolean).join(" ") || undefined}
          className="min-h-[44px] tabular-nums" />
        {isEdit && <p id={id("acc-help")} className="text-xs text-muted-foreground">Leave blank to keep the saved one</p>}
        {errors.accountNumber && <p id={errId("acc")} className="text-xs text-destructive">{errors.accountNumber}</p>}
      </div>

      {(!isEdit || values.accountNumber.trim().length > 0) && (
        <div className="space-y-1.5">
          <Label htmlFor={id("acc2")}>Confirm bank account number</Label>
          <Input id={id("acc2")} type="text" inputMode="numeric" autoComplete="off" spellCheck={false} maxLength={18}
            placeholder="Re-enter bank account number" value={values.confirmAccountNumber}
            onChange={(e) => setField("confirmAccountNumber", e.target.value.replace(/\D/g, ""))}
            onPaste={(e) => e.preventDefault()} disabled={isSubmitting}
            aria-describedby={errors.confirmAccountNumber ? errId("acc2") : undefined} className="min-h-[44px] tabular-nums" />
          {errors.confirmAccountNumber && <p id={errId("acc2")} className="text-xs text-destructive">{errors.confirmAccountNumber}</p>}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor={id("ifsc")}>IFSC code</Label>
          <Input id={id("ifsc")} type="text" autoComplete="off" spellCheck={false} maxLength={11} placeholder="HDFC0001234"
            value={values.ifsc} onChange={(e) => setField("ifsc", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            disabled={isSubmitting} aria-describedby={errors.ifsc ? errId("ifsc") : undefined} className="min-h-[44px] uppercase tabular-nums" />
          {errors.ifsc && <p id={errId("ifsc")} className="text-xs text-destructive">{errors.ifsc}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={id("upi")}>UPI ID (optional)</Label>
          <Input id={id("upi")} type="text" autoComplete="off" spellCheck={false} placeholder="yourname@bank"
            value={values.upiId} onChange={(e) => setField("upiId", e.target.value)} disabled={isSubmitting}
            aria-describedby={errors.upiId ? errId("upi") : undefined} className="min-h-[44px]" />
          {errors.upiId && <p id={errId("upi")} className="text-xs text-destructive">{errors.upiId}</p>}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={id("pan")}>PAN</Label>
        <Input id={id("pan")} type="text" autoComplete="off" spellCheck={false} maxLength={10}
          placeholder={isEdit ? "Enter new PAN to replace" : "ABCDE1234F"} value={values.pan}
          onChange={(e) => setField("pan", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} disabled={isSubmitting}
          aria-describedby={[isEdit ? id("pan-help") : "", errors.pan ? errId("pan") : ""].filter(Boolean).join(" ") || undefined}
          className="min-h-[44px] uppercase tabular-nums" />
        {isEdit && <p id={id("pan-help")} className="text-xs text-muted-foreground">Leave blank to keep the saved one</p>}
        {errors.pan && <p id={errId("pan")} className="text-xs text-destructive">{errors.pan}</p>}
      </div>

      {isEdit && values.pan.trim().length > 0 && (
        <div className="space-y-1.5">
          <Label htmlFor={id("pan2")}>Confirm PAN</Label>
          <Input id={id("pan2")} type="text" autoComplete="off" spellCheck={false} maxLength={10} placeholder="Re-enter PAN"
            value={values.confirmPan} onChange={(e) => setField("confirmPan", e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            onPaste={(e) => e.preventDefault()} disabled={isSubmitting}
            aria-describedby={errors.confirmPan ? errId("pan2") : undefined} className="min-h-[44px] uppercase tabular-nums" />
          {errors.confirmPan && <p id={errId("pan2")} className="text-xs text-destructive">{errors.confirmPan}</p>}
        </div>
      )}

      {requireConsent && (
        /* TODO: Legal review required for host payout & tax deduction consent copy. */
        <div className="border-t border-border pt-3 space-y-1.5">
          <div className="flex items-start gap-3">
            <Checkbox id={id("consent")} checked={values.consent} onCheckedChange={(c) => setField("consent", c === true)}
              disabled={isSubmitting} aria-describedby={errors.consent ? errId("consent") : undefined} className="mt-0.5 h-5 w-5" />
            <label htmlFor={id("consent")} className="text-xs sm:text-sm text-foreground leading-relaxed cursor-pointer">
              I confirm these details belong to me and are correct. ParkMitra uses them only to pay my earnings and for tax records, and may deduct taxes required by law.{" "}
              <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">Privacy Policy</Link>
            </label>
          </div>
          {errors.consent && <p id={errId("consent")} className="text-xs text-destructive">{errors.consent}</p>}
        </div>
      )}

      <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
        {onCancel && <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting} className="sm:flex-1 min-h-[44px]">Cancel</Button>}
        <Button type="submit" disabled={isSubmitting} className="sm:flex-1 min-h-[44px]">
          {isSubmitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />Saving...</> : submitLabel ?? (isEdit ? "Save Changes" : "Save Payout Details")}
        </Button>
      </div>
    </form>
  );
};

export default PayoutAccountForm;
