import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { hasEmailAuth, isAuthProviderEnabled } from "@/config/authConfig";
import { GoogleSignIn } from "@/components/GoogleSignIn";
import { useNavigate } from "react-router-dom";
import { withRedirect } from "@/lib/redirect";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  redirectPath?: string;
  title?: string;
  description?: string;
};

const AuthRequiredModal = ({
  open,
  onOpenChange,
  redirectPath,
  title = "Sign in required",
  description = "Please sign in to continue",
}: Props) => {
  const navigate = useNavigate();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[92vw] max-w-[440px] rounded-dialog border border-border bg-card p-6 sm:p-7 mx-auto space-y-2">
        <DialogHeader className="text-center sm:text-center space-y-1.5">
          <DialogTitle className="font-display text-lg sm:text-xl font-semibold text-foreground text-center">
            {title}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground text-center leading-relaxed">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 pt-2">
          {hasEmailAuth() && (
            <Button
              type="button"
              className="w-full min-h-[44px]"
              onClick={() => navigate(withRedirect("/login", redirectPath))}
            >
              Continue with Email
            </Button>
          )}

          {isAuthProviderEnabled("google") && (
            <GoogleSignIn redirectTo={redirectPath} />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AuthRequiredModal;