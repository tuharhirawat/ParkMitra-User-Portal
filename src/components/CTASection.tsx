import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import AuthRequiredModal from "@/components/AuthRequiredModal";
import { useAuthGuard } from "@/hooks/useAuthGuard";

const CTASection = () => {
  const navigate = useNavigate();
  const { authOpen, setAuthOpen, requireAuth, redirectPath } = useAuthGuard();

  return (
    <section className="py-14 sm:py-16 lg:py-20 bg-background">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={{ duration: 0.18, ease: [0.2, 0.7, 0.2, 1] }}
          className="rounded-card bg-footer text-footer-text border border-border/40 dark:border-border p-7 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 lg:gap-10"
        >
          <div className="min-w-0">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-footer-text">
              Got an Empty Parking Space?
            </h2>
            <p className="mt-2.5 text-[15px] sm:text-base leading-relaxed text-footer-muted max-w-[54ch]">
              Turn your unused driveway, garage, or plot into a steady income stream. Join thousands of hosts earning with Park Mitra.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row lg:shrink-0 gap-3">
            <Button
              size="lg"
              className="min-h-[44px] w-full sm:w-auto px-6 bg-[#FFFDFA] text-[#202D37] hover:bg-[#EBE6DB] active:bg-[#D9D5CB] border-transparent whitespace-nowrap"
              onClick={() =>
                requireAuth(
                  () => navigate("/host/host-listing"),
                  "/host/host-listing"
                )
              }
            >
              List Your Space - It's Free
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="min-h-[44px] w-full sm:w-auto px-6 bg-transparent border-white/35 text-footer-text hover:bg-white/10 hover:text-footer-text hover:border-white/55 whitespace-nowrap"
              onClick={() => navigate("/search")}
            >
              Find Parking Now
            </Button>
          </div>
        </motion.div>
      </div>

      <AuthRequiredModal
        open={authOpen}
        onOpenChange={setAuthOpen}
        redirectPath={redirectPath}
        title="Become a host"
        description="Sign in to list your parking space and start earning"
      />
    </section>
  );
};

export default CTASection;
