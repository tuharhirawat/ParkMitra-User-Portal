import HeroSection from "@/components/HeroSection";
import PromotionalBannerCarousel from "@/components/PromotionalBannerCarousel";
import HowItWorks from "@/components/HowItWorks";
import FeaturesSection from "@/components/FeaturesSection";
import CTASection from "@/components/CTASection";

const Index = () => (
  <div className="bg-background">
    <HeroSection />
    <PromotionalBannerCarousel />
    <HowItWorks />
    <FeaturesSection />
    <CTASection />
  </div>
);

export default Index;
