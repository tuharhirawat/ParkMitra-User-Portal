import { motion } from "framer-motion";
import { Search, CalendarCheck, Navigation, Star } from "lucide-react";

const steps = [
  { icon: Search, title: "Search", desc: "Find parking spaces near your destination with smart filters." },
  { icon: CalendarCheck, title: "Book & Pay", desc: "Reserve your spot instantly with secure online payment." },
  { icon: Navigation, title: "Navigate", desc: "Get turn-by-turn directions to your parking space." },
  { icon: Star, title: "Rate", desc: "Share your experience and help build a trusted community." },
];

const HowItWorks = () => (
  <section className="py-14 sm:py-16 lg:py-20 bg-background border-b border-border">
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
      <div className="mb-10 sm:mb-12">
        <h2 className="font-display text-2xl sm:text-3xl lg:text-[34px] font-semibold tracking-tight text-foreground">
          How It Works
        </h2>
        <p className="mt-2 text-[15px] text-muted-foreground max-w-[52ch]">
          Park in 4 simple steps - no hassle, no stress.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8 lg:gap-x-8">
        {steps.map((s, i) => (
          <motion.div
            key={s.title}
            initial={{ opacity: 0, y: 6 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={{ duration: 0.18, delay: i * 0.03, ease: [0.2, 0.7, 0.2, 1] }}
            className="border-t border-border pt-5"
          >
            <div className="flex items-center justify-between gap-3">
              <s.icon className="w-6 h-6 text-primary shrink-0" aria-hidden="true" />
              <span className="text-xs font-medium tracking-wider text-muted-foreground tabular-nums">
                STEP {i + 1}
              </span>
            </div>
            <h3 className="font-display text-lg font-semibold text-foreground mt-4">
              {s.title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {s.desc}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  </section>
);

export default HowItWorks;
