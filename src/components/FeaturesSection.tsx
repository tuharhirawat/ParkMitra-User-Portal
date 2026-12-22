import { motion } from "framer-motion";
import { Shield, Clock, Wallet, MapPin, Car, Star } from "lucide-react";

const features = [
  { icon: MapPin, title: "Location-Based Search", desc: "Find the closest parking spaces with real-time map integration." },
  { icon: Shield, title: "Verified & Safe", desc: "Every host is verified. CCTV, gated, and covered options available." },
  { icon: Clock, title: "Flexible Booking", desc: "Book hourly or daily. Cancel anytime with clear refund policies." },
  { icon: Wallet, title: "Secure Payments", desc: "Pay via UPI, cards, or wallets with complete transaction security." },
  { icon: Car, title: "Vehicle Filters", desc: "Filter by vehicle type - bike, car. Find the perfect fit." },
  { icon: Star, title: "Ratings & Reviews", desc: "Community-driven trust with transparent host and user ratings." },
];

const FeaturesSection = () => (
  <section className="py-14 sm:py-16 lg:py-20 bg-secondary/60 dark:bg-secondary/35 border-b border-border">
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
      <div className="mb-10 sm:mb-12">
        <h2 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-semibold tracking-tight text-foreground">
          Why Park Mitra?
        </h2>
        <p className="mt-2 text-[15px] text-muted-foreground max-w-[52ch]">
          Everything you need for stress-free parking, all in one place.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {features.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 6 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.18, delay: i * 0.03, ease: [0.2, 0.7, 0.2, 1] }}
            className="bg-card border border-border rounded-card p-5 sm:p-6"
          >
            <f.icon className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
            <h3 className="font-display text-[17px] font-semibold text-foreground mt-4">
              {f.title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {f.desc}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default FeaturesSection;
