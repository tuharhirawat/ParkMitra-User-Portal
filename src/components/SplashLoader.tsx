import { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Car } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

type SplashPhase = "filling" | "holding" | "splitting" | "done";

interface SplashLoaderProps {
  /** Optional Promise for preloading the initial lazy route chunk in parallel. */
  initialRouteReady?: Promise<unknown>;
  /** Hard safety ceiling so a stalled network call can never trap users. */
  safetyTimeoutMs?: number;
  /** Minimum smooth completion duration (ms) once ready so the fill reads cleanly. */
  minFillMs?: number;
  /** Optional callback fired once the overlay fully unmounts. */
  onComplete?: () => void;
}

const VIEWBOX_W = 760;
const VIEWBOX_H = 148;
// Glyph vertical bounds for "ParkMitra" (Plus Jakarta Sans 800, 118px, baseline y=114)
const LIQUID_START_Y = 128; // Empty (below baseline)
const LIQUID_END_Y = 2;     // Full (wave crest safely clears cap-height)
const HOLD_BEFORE_SPLIT_MS = 130;
const SPLIT_DURATION_MS = 780;
const SPLIT_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];
const ENTRANCE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

// Seamless two-period wave path (width = 2 * VIEWBOX_W = 1520) so translating -760px loops cleanly.
const FRONT_WAVE_PATH =
  "M 0 18 Q 95 2, 190 18 T 380 18 T 570 18 T 760 18 T 950 18 T 1140 18 T 1330 18 T 1520 18 V 180 H 0 Z";
const BACK_WAVE_PATH =
  "M 0 20 Q 95 36, 190 20 T 380 20 T 570 20 T 760 20 T 950 20 T 1140 20 T 1330 20 T 1520 20 V 180 H 0 Z";
const WAVE_CREST_HIGHLIGHT =
  "M 0 18 Q 95 2, 190 18 T 380 18 T 570 18 T 760 18 T 950 18 T 1140 18 T 1330 18 T 1520 18";

interface ArtworkProps {
  idPrefix: string;
  liquidY: number;
  animateWaves: boolean;
  skipEntrance?: boolean;
  liquidLayerRef?: React.RefObject<SVGGElement | null>;
}

/**
 * Pure SVG wordmark composition with liquid waves strictly clipped to the
 * "ParkMitra" letterforms. Uses unique gradient/clipPath IDs per instance so
 * the upper and lower split curtains render identically in every browser.
 */
const SplashComposition = ({
  idPrefix,
  liquidY,
  animateWaves,
  skipEntrance = false,
  liquidLayerRef,
}: ArtworkProps) => {
  const clipId = `${idPrefix}-text-clip`;
  const frontGradId = `${idPrefix}-wave-front`;
  const backGradId = `${idPrefix}-wave-back`;
  const strokeGradId = `${idPrefix}-stroke`;

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center px-6 select-none overflow-hidden bg-background">
      {/* Subtle architectural radial glow matching Oxford & Sand polarity */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 48% at 50% 50%, hsl(var(--primary) / 0.085) 0%, hsl(var(--brass-decorative) / 0.035) 38%, transparent 72%)",
        }}
      />

      {/* Subtle corner hairline framing for cinematic editorial polish */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-5 sm:inset-8 border border-border/45 rounded-[14px]"
      />

      <motion.div
        initial={skipEntrance ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: skipEntrance ? 0 : 0.55, ease: ENTRANCE_EASE }}
        className="relative z-10 flex flex-col items-center justify-center w-full max-w-[700px]"
      >
        {/* Existing ParkMitra rounded-square Car logo mark */}
        <motion.div
          initial={skipEntrance ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: skipEntrance ? 0 : 0.48, ease: ENTRANCE_EASE }}
          className="mb-5 sm:mb-7 relative"
        >
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-primary flex items-center justify-center shadow-lg ring-1 ring-primary/25 ring-offset-4 ring-offset-background">
            <Car className="w-7 h-7 sm:w-8 sm:h-8 text-primary-foreground" aria-hidden="true" />
          </div>
          <span
            aria-hidden="true"
            className="absolute -bottom-1 -right-1 w-3 h-3 rounded-full bg-brass-decorative ring-2 ring-background"
          />
        </motion.div>

        {/* Bold outlined "ParkMitra" wordmark with clipped continuous liquid waves */}
        <div className="w-[min(88vw,680px)] aspect-[760/148]">
          <svg
            viewBox={`0 0 ${VIEWBOX_W} ${VIEWBOX_H}`}
            className="w-full h-full overflow-visible"
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <clipPath id={clipId}>
                <text
                  x={VIEWBOX_W / 2}
                  y={114}
                  textAnchor="middle"
                  fontFamily="'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"
                  fontWeight={800}
                  fontSize={118}
                  letterSpacing="-0.03em"
                >
                  ParkMitra
                </text>
              </clipPath>

              <linearGradient id={frontGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="hsl(var(--primary-pressed))" />
                <stop offset="48%" stopColor="hsl(var(--primary))" />
                <stop offset="86%" stopColor="hsl(var(--primary-hover))" />
                <stop offset="100%" stopColor="hsl(var(--brass-decorative))" stopOpacity="0.88" />
              </linearGradient>

              <linearGradient id={backGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.38" />
                <stop offset="55%" stopColor="hsl(var(--brass-decorative))" stopOpacity="0.32" />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0.45" />
              </linearGradient>

              <linearGradient id={strokeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.52" />
                <stop offset="50%" stopColor="hsl(var(--foreground))" stopOpacity="0.32" />
                <stop offset="100%" stopColor="hsl(var(--brass-readable))" stopOpacity="0.46" />
              </linearGradient>
            </defs>

            {/* Empty architectural outline drawn behind liquid */}
            <text
              x={VIEWBOX_W / 2}
              y={114}
              textAnchor="middle"
              fontFamily="'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"
              fontWeight={800}
              fontSize={118}
              letterSpacing="-0.03em"
              fill="hsl(var(--foreground) / 0.035)"
              stroke={`url(#${strokeGradId})`}
              strokeWidth={1.9}
              strokeLinejoin="round"
            >
              ParkMitra
            </text>

            {/* Clipped liquid-fill wave group — strictly constrained inside text boundaries */}
            <g clipPath={`url(#${clipId})`}>
              <g
                ref={liquidLayerRef}
                style={{ transform: `translate3d(0, ${liquidY}px, 0)` }}
              >
                {/* Rear wave layer for translucent depth */}
                <path
                  d={BACK_WAVE_PATH}
                  fill={`url(#${backGradId})`}
                  style={
                    animateWaves
                      ? {
                          animation: "pm-wave-drift-back 3.8s linear infinite",
                          willChange: "transform",
                        }
                      : undefined
                  }
                />
                {/* Primary rich liquid layer */}
                <g
                  style={
                    animateWaves
                      ? {
                          animation: "pm-wave-drift-front 2.35s linear infinite",
                          willChange: "transform",
                        }
                      : undefined
                  }
                >
                  <path d={FRONT_WAVE_PATH} fill={`url(#${frontGradId})`} />
                  <path
                    d={WAVE_CREST_HIGHLIGHT}
                    fill="none"
                    stroke="hsl(var(--brass-decorative) / 0.72)"
                    strokeWidth={2.2}
                  />
                </g>
              </g>
            </g>

            {/* Subtle top hairline stroke keeps letter edges crisp as water rises */}
            <text
              x={VIEWBOX_W / 2}
              y={114}
              textAnchor="middle"
              fontFamily="'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"
              fontWeight={800}
              fontSize={118}
              letterSpacing="-0.03em"
              fill="none"
              stroke="hsl(var(--primary) / 0.24)"
              strokeWidth={1.2}
              strokeLinejoin="round"
            >
              ParkMitra
            </text>
          </svg>
        </div>

        {/* Restrained editorial tagline beneath the wordmark */}
        <motion.p
          initial={skipEntrance ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: skipEntrance ? 0 : 0.55,
            delay: skipEntrance ? 0 : 0.14,
            ease: ENTRANCE_EASE,
          }}
          className="mt-4 sm:mt-5 text-[11px] sm:text-xs font-medium tracking-[0.28em] uppercase text-muted-foreground"
        >
          Park · Book · Earn
        </motion.p>
      </motion.div>
    </div>
  );
};

const SplashLoader = ({
  initialRouteReady,
  safetyTimeoutMs = 6000,
  minFillMs = 680,
  onComplete,
}: SplashLoaderProps) => {
  const { loading: authLoading } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const uid = useId().replace(/:/g, "");

  const [phase, setPhase] = useState<SplashPhase>("filling");
  const [routeReady, setRouteReady] = useState(() => !initialRouteReady);
  const [timedOut, setTimedOut] = useState(false);

  const liquidLayerRef = useRef<SVGGElement | null>(null);
  const progressRef = useRef(0);
  const hasCompletedOnceRef = useRef(false);
  const startTimeRef = useRef<number>(Date.now());
  const readyRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Track initial route chunk preload (never fails closed — resolves even on error).
  useEffect(() => {
    if (!initialRouteReady) {
      setRouteReady(true);
      return;
    }
    let cancelled = false;
    initialRouteReady.then(
      () => {
        if (!cancelled) setRouteReady(true);
      },
      () => {
        if (!cancelled) setRouteReady(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [initialRouteReady]);

  // Safety timeout guarantees a stalled /Auth/Me or slow network can never lock the screen.
  useEffect(() => {
    if (hasCompletedOnceRef.current) return;
    const timer = window.setTimeout(() => {
      setTimedOut(true);
    }, safetyTimeoutMs);
    return () => window.clearTimeout(timer);
  }, [safetyTimeoutMs]);

  const appReady = (!authLoading && routeReady) || timedOut;
  readyRef.current = appReady;

  // Drive the liquid fill with requestAnimationFrame and direct DOM transform
  // updates for silky 60fps performance and zero per-frame React re-renders.
  useEffect(() => {
    if (hasCompletedOnceRef.current || phase !== "filling") return;

    if (prefersReducedMotion) {
      if (!appReady) {
        if (liquidLayerRef.current) {
          liquidLayerRef.current.style.transform = `translate3d(0, ${LIQUID_START_Y - (LIQUID_START_Y - LIQUID_END_Y) * 0.72}px, 0)`;
        }
        return;
      }
      progressRef.current = 1;
      if (liquidLayerRef.current) {
        liquidLayerRef.current.style.transform = `translate3d(0, ${LIQUID_END_Y}px, 0)`;
      }
      hasCompletedOnceRef.current = true;
      setPhase("done");
      onCompleteRef.current?.();
      return;
    }

    let rafId = 0;
    let lastTs: number | null = null;

    const step = (now: number) => {
      if (lastTs === null) lastTs = now;
      const dt = Math.min(64, Math.max(0, now - lastTs)) / 1000;
      lastTs = now;
      const elapsed = Date.now() - startTimeRef.current;

      let next = progressRef.current;

      if (!readyRef.current) {
        // Approach ~86% smoothly while real background initialization finishes.
        const ceiling = 0.86;
        const rate = next < 0.35 ? 1.15 : next < 0.65 ? 0.55 : 0.22;
        next = Math.min(ceiling, next + (ceiling - next) * rate * dt + 0.08 * dt);
      } else {
        // Once the app is genuinely ready, smoothly complete to 100% without
        // unnecessary waiting (while respecting a crisp minimum visual beat).
        const remainingMinSec = Math.max(0.24, (minFillMs - elapsed) / 1000);
        const needed = 1 - next;
        const speed = Math.max(needed / remainingMinSec, 1.35);
        next = Math.min(1, next + speed * dt);
      }

      progressRef.current = next;

      if (liquidLayerRef.current) {
        const y = LIQUID_START_Y - (LIQUID_START_Y - LIQUID_END_Y) * next;
        liquidLayerRef.current.style.transform = `translate3d(0, ${y}px, 0)`;
      }

      if (next >= 0.999 && readyRef.current) {
        progressRef.current = 1;
        if (liquidLayerRef.current) {
          liquidLayerRef.current.style.transform = `translate3d(0, ${LIQUID_END_Y}px, 0)`;
        }
        setPhase("holding");
        return;
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, prefersReducedMotion, appReady, minFillMs]);

  // Brief hold on fully filled wordmark, then split horizontally into two curtains.
  useEffect(() => {
    if (phase === "holding") {
      const t = window.setTimeout(() => setPhase("splitting"), HOLD_BEFORE_SPLIT_MS);
      return () => window.clearTimeout(t);
    }
    if (phase === "splitting") {
      const t = window.setTimeout(() => {
        hasCompletedOnceRef.current = true;
        setPhase("done");
        onCompleteRef.current?.();
      }, SPLIT_DURATION_MS + 40);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [phase]);

  // Never show again after initial app load finishes (immune to internal navigation / API fetches).
  if (phase === "done") return null;

  const isSplitting = phase === "splitting";
  const currentLiquidY =
    LIQUID_START_Y - (LIQUID_START_Y - LIQUID_END_Y) * progressRef.current;

  return (
    <div
      data-testid="parkmitra-splash-loader"
      data-phase={phase}
      role={isSplitting ? undefined : "status"}
      aria-live={isSplitting ? undefined : "polite"}
      aria-label={isSplitting ? undefined : "Loading ParkMitra"}
      aria-hidden={isSplitting ? true : undefined}
      className={`fixed inset-0 z-[9999] overflow-hidden ${isSplitting ? "pointer-events-none" : ""}`}
    >
      {!isSplitting ? (
        <SplashComposition
          idPrefix={`${uid}-full`}
          liquidY={currentLiquidY}
          animateWaves={!prefersReducedMotion}
          liquidLayerRef={liquidLayerRef}
        />
      ) : (
        <>
          {/* Upper half curtain — moves smoothly upward */}
          <motion.div
            data-testid="splash-curtain-top"
            initial={{ y: "0%" }}
            animate={{ y: "-100%" }}
            transition={{ duration: SPLIT_DURATION_MS / 1000, ease: SPLIT_EASE }}
            style={{
              clipPath: "inset(0 0 calc(50% - 0.5px) 0)",
              willChange: "transform",
            }}
            className="absolute inset-0"
          >
            <SplashComposition
              idPrefix={`${uid}-top`}
              liquidY={LIQUID_END_Y}
              animateWaves={false}
              skipEntrance
            />
          </motion.div>

          {/* Lower half curtain — moves smoothly downward */}
          <motion.div
            data-testid="splash-curtain-bottom"
            initial={{ y: "0%" }}
            animate={{ y: "100%" }}
            transition={{ duration: SPLIT_DURATION_MS / 1000, ease: SPLIT_EASE }}
            style={{
              clipPath: "inset(calc(50% - 0.5px) 0 0 0)",
              willChange: "transform",
            }}
            className="absolute inset-0"
          >
            <SplashComposition
              idPrefix={`${uid}-bottom`}
              liquidY={LIQUID_END_Y}
              animateWaves={false}
              skipEntrance
            />
          </motion.div>

          {/* Delicate brass hairline seam that flashes out as the curtain parts */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0.65, scaleX: 0.25 }}
            animate={{ opacity: 0, scaleX: 1 }}
            transition={{ duration: 0.42, ease: ENTRANCE_EASE }}
            className="pointer-events-none absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-brass-decorative to-transparent"
          />
        </>
      )}
    </div>
  );
};

export default SplashLoader;
