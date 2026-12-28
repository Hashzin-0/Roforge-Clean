"use client";

import {
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import * as React from "react";
import { clamp, getTextContent, lerp } from "../lib/text-utils";
import { counterElasticField, elasticEnergy, elasticFeedbackBounce, elasticFrontInfluence, elasticTravel, nextElasticSweep } from "./elastic-wave";

/**
 * How the weight emphasis is driven:
 * - `auto`  — a spotlight sweeps across the text on its own (default).
 * - `hover` — the emphasis follows the pointer while it's over the text.
 */
export type ElasticTextMode = "auto" | "hover";

export type ElasticTextProps = React.HTMLAttributes<HTMLSpanElement> & {
  children: React.ReactNode;
  mode?: ElasticTextMode;
  /** Resting (lightest) font weight. */
  minWeight?: number;
  /** Peak (heaviest) font weight under the spotlight / pointer. */
  maxWeight?: number;
  /** Seconds for one full `auto` sweep across the text. */
  duration?: number;
  /** Repeat the `auto` sweep. */
  loop?: boolean;
  /** Start the `auto` sweep only once the text scrolls into view. */
  startOnView?: boolean;
  /** Random idle pulses on visible homepage highlights only. */
  ambient?: boolean;
  /** Optional position supplied by a companion effect instead of the auto clock. */
  autoSpotlight?: MotionValue<number>;
  /** Add a small vertical accent to an externally driven feedback sweep. */
  feedbackBounce?: boolean;
  /** Optional activation gate for compound controls, such as a card hover. */
  active?: boolean;
  /** Push the moving font-weight spotlight and its horizontal elastic reach farther. */
  dramatic?: boolean;
  /** Pointer influence radius in px (`hover` mode). */
  radius?: number;
};

const SPRING = { stiffness: 150, damping: 18, mass: 1 } as const;
const AUTO_SPREAD = 3.1;
const DRAMATIC_SPREAD = 4.45;
const VIEW_THRESHOLD = 0.3;

// Uses the theme sans font (Geist is a variable font with a `wght` axis); on a
// non-variable font the weight steps to the nearest available cut.
const CONTAINER_CLASS =
  "relative inline-block font-sans leading-[1.1] text-inherit [font-optical-sizing:auto] [font-variation-settings:'wght'_400]";
const SEGMENT_CLASS =
  "inline-block whitespace-pre [font-variation-settings:'wght'_var(--et-wght,400)] [will-change:font-variation-settings] motion-reduce:[will-change:auto]";

type SegmentProps = {
  segment: string;
  count: number;
  index: number;
  minWeight: number;
  maxWeight: number;
  reducedMotion: boolean;
  synchronized: boolean;
  feedbackBounce: boolean;
  dramatic: boolean;
  mode: ElasticTextMode;
  spotlight: ReturnType<typeof useMotionValue<number>>;
  counterSweep: MotionValue<boolean>;
  pointerX: ReturnType<typeof useMotionValue<number>>;
  pointerActive: ReturnType<typeof useMotionValue<number>>;
  getCenter: (index: number) => number;
  radius: number;
};

function Segment({
  segment,
  count,
  index,
  minWeight,
  maxWeight,
  reducedMotion,
  synchronized,
  feedbackBounce,
  dramatic,
  mode,
  spotlight,
  counterSweep,
  pointerX,
  pointerActive,
  getCenter,
  radius,
}: SegmentProps) {
  const spread = dramatic ? DRAMATIC_SPREAD : AUTO_SPREAD;
  const autoField = useTransform(() => {
    const position = spotlight.get();
    if (counterSweep.get()) return counterElasticField(index, position, count - 1, spread, dramatic);
    return {
      influence: elasticFrontInfluence(index - position, spread),
      translate: elasticTravel(index - position, elasticEnergy(position, 0, count - 1, spread), spread * .65, dramatic),
    };
  });
  const autoWeight = useTransform(autoField, ({ influence }) =>
    lerp(minWeight, maxWeight, Math.min(1, influence))
  );

  const hoverWeight = useTransform([pointerX, pointerActive], (latest) => {
    const [x, active] = latest as [number, number];
    if (!active) {
      return minWeight;
    }
    const distance = Math.abs(x - getCenter(index));
    const influence = clamp(1 - distance / radius, 0, 1);
    return lerp(minWeight, maxWeight, influence);
  });

  const rawWeight = mode === "hover" ? hoverWeight : autoWeight;
  const sprungWeight = useSpring(rawWeight, dramatic ? { stiffness: 166, damping: 16, mass: 1 } : SPRING);
  const weight = synchronized ? rawWeight : sprungWeight;
  const scaleX = useTransform(() => {
    const value = weight.get();
    const field = autoField.get();
    const range = Math.max(1, maxWeight - minWeight);
    const baseline = clamp((value - minWeight) / range, 0, 1);
    // The font weight saturates, but combined pressure at the meeting point
    // still reads as wider glyphs even if opposing displacements cancel.
    const overlap = Math.max(0, field.influence - 1);
    return 1 + (baseline + overlap) * (dramatic ? .18 : .09);
  });
  const autoX = useTransform(autoField, ({ translate }) => translate + "em");
  const bounceY = useTransform(() =>
    (feedbackBounce && synchronized ? elasticFeedbackBounce(index - spotlight.get()) : 0) + "em"
  );
  const hoverX = useTransform([pointerX, pointerActive], (values) => {
    const [x, active] = values as [number, number];
    return elasticTravel(getCenter(index) - x, active, radius * .6, dramatic) + "em";
  });


  if (reducedMotion) {
    return (
      <span
        className={SEGMENT_CLASS}
        data-elastic-segment=""
        style={{ "--et-wght": minWeight } as React.CSSProperties}
      >
        {segment}
      </span>
    );
  }

  const segmentStyle = { "--et-wght": weight, x: mode === "hover" ? hoverX : autoX, scaleX, ...(feedbackBounce && synchronized ? { y: bounceY } : {}) };
  return (
    <motion.span
      className={SEGMENT_CLASS}
      data-elastic-segment=""
      style={segmentStyle}
      aria-hidden={segment.trim() === "" ? true : undefined}
    >
      {segment}
    </motion.span>
  );
}

const ElasticText = React.forwardRef<HTMLSpanElement, ElasticTextProps>(
  (
    {
      children,
      className,
      mode = "auto",
      minWeight = 300,
      maxWeight = 900,
      duration = 2,
      loop = true,
      ambient = false,
      startOnView = true,
      autoSpotlight,
      feedbackBounce = false,
      active = true,
      dramatic = false,
      radius = 120,
      ...props
    },
    ref,
  ) => {
    const reducedMotion = useReducedMotion() ?? false;
    const containerRef = React.useRef<HTMLSpanElement>(null);
    const mergedRef = React.useCallback(
      (node: HTMLSpanElement | null) => {
        containerRef.current = node;
        if (typeof ref === "function") {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );

    const textContent = getTextContent(children);
    const segments = React.useMemo(
      () => (textContent ? [...textContent] : null),
      [textContent],
    );

    // Start off the left edge so the first paint is uniform normal weight — at
    // position 0 the leading character would render at max weight (a "big P"
    // flash) before the sweep effect runs.
    const spotlight = useMotionValue(dramatic ? -DRAMATIC_SPREAD : -AUTO_SPREAD);
    const counterSweep = useMotionValue(false);
    const pointerX = useMotionValue(0);
    const pointerActive = useMotionValue(0);
    const centersRef = React.useRef<number[]>([]);
    const getCenter = React.useCallback(
      (index: number) => centersRef.current[index] ?? 0,
      [],
    );

    // Auto mode: sweep the spotlight across the characters. When `startOnView`
    // is set, hold off until the text scrolls into view via IntersectionObserver.
    React.useEffect(() => {
      if (!active && !autoSpotlight) spotlight.set(dramatic ? -DRAMATIC_SPREAD : -AUTO_SPREAD);
      if (ambient || reducedMotion || !active || autoSpotlight || mode !== "auto" || !segments) {
        return;
      }
      const last = Math.max(segments.length - 1, 1);
      // Rest off the left edge so every character sits at normal weight until
      // the sweep actually starts (no leading-character flash while waiting).
      const padding = dramatic ? DRAMATIC_SPREAD : AUTO_SPREAD;
      spotlight.set(-padding);

      const start = () =>
        loop
          ? // Loop: sweep back and forth forever.
            animate(spotlight, [0, last], {
              duration,
              repeat: Number.POSITIVE_INFINITY,
              repeatType: "mirror",
              ease: "easeInOut",
            })
          : // Once: a single pass that starts and ends off the text (padded by
            // AUTO_SPREAD on both sides) so the weight settles back to normal
            // everywhere instead of leaving the leading characters emphasized.
            animate(spotlight, [-padding, last + padding], {
              duration,
              ease: "easeInOut",
            });

      const node = containerRef.current;
      if (
        !startOnView ||
        !node ||
        typeof IntersectionObserver === "undefined"
      ) {
        const controls = start();
        return () => controls.stop();
      }

      let controls: ReturnType<typeof animate> | undefined;
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              controls = start();
              observer.disconnect();
              break;
            }
          }
        },
        { threshold: VIEW_THRESHOLD },
      );
      observer.observe(node);
      return () => {
        observer.disconnect();
        controls?.stop();
      };
    }, [active, ambient, autoSpotlight, dramatic, duration, loop, mode, reducedMotion, segments, spotlight, startOnView]);

    React.useEffect(() => {
      const node = containerRef.current;
      if (!ambient || !node || !segments || !active || reducedMotion || autoSpotlight || mode !== "auto") return;
      const padding = dramatic ? DRAMATIC_SPREAD : AUTO_SPREAD;
      const last = Math.max(segments.length - 1, 1);
      let visible = false;
      let timer = 0;
      let controls: ReturnType<typeof animate> | undefined;
      const canPlay = () => visible && !document.hidden && document.documentElement.dataset.motion !== "off";
      const stop = () => {
        window.clearTimeout(timer);
        controls?.stop();
        counterSweep.set(false);
        spotlight.set(-padding);
      };
      const schedule = (elapsed = 0) => {
        if (!canPlay()) return;
        const sweep = nextElasticSweep(last, padding, duration);
        timer = window.setTimeout(() => {
          if (!canPlay()) return;
          const start = performance.now();
          spotlight.set(sweep.positions[0]);
          counterSweep.set(sweep.crossing);
          controls = animate(spotlight, sweep.positions, {
            duration: sweep.duration,
            times: sweep.times,
            ease: sweep.pause ? ["easeInOut", "linear", "easeInOut"] : "easeInOut",
            onComplete: () => {
              spotlight.set(-padding);
              counterSweep.set(false);
              schedule(performance.now() - start);
            },
          });
        }, Math.max(0, sweep.intervalMs - elapsed));
      };
      const sync = () => { stop(); schedule(); };
      const observer = typeof IntersectionObserver === "function" ? new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= .3;
        sync();
      }, { threshold: [.3] }) : undefined;
      if (observer) observer.observe(node);
      else { visible = true; schedule(); }
      document.addEventListener("visibilitychange", sync);
      window.addEventListener("roforge-visual-preferences", sync);
      return () => {
        stop();
        observer?.disconnect();
        document.removeEventListener("visibilitychange", sync);
        window.removeEventListener("roforge-visual-preferences", sync);
      };
    }, [active, ambient, autoSpotlight, counterSweep, dramatic, duration, mode, reducedMotion, segments, spotlight]);

    const updateCenters = React.useCallback(() => {
      const container = containerRef.current;
      if (!container) {
        return;
      }
      const spans = container.querySelectorAll<HTMLElement>("[data-elastic-segment]");
      const { left } = container.getBoundingClientRect();
      centersRef.current = Array.from(spans, (span) => left + span.offsetLeft + span.offsetWidth / 2);
    }, []);

    React.useLayoutEffect(() => {
      if (mode !== "hover") {
        return;
      }
      updateCenters();
      if (typeof window === "undefined") {
        return;
      }
      window.addEventListener("resize", updateCenters);
      return () => window.removeEventListener("resize", updateCenters);
    }, [mode, updateCenters]);

    const handleMouseMove = React.useCallback(
      (event: React.MouseEvent<HTMLSpanElement>) => {
        if (mode !== "hover") {
          return;
        }
        updateCenters();
        pointerX.set(event.clientX);
      },
      [mode, pointerX, updateCenters],
    );

    const interactionProps =
      mode === "hover" && !reducedMotion
        ? {
            onMouseEnter: () => pointerActive.set(1),
            onMouseLeave: () => pointerActive.set(0),
            onMouseMove: handleMouseMove,
          }
        : undefined;

    if (!segments) {
      return (
        <span
          ref={mergedRef}
          data-slot="elastic-text"
          className={`${CONTAINER_CLASS} ${className ?? ""}`}
          style={{ "--et-wght": minWeight } as React.CSSProperties}
          {...props}
        >
          {children}
        </span>
      );
    }

    return (
      <span
        ref={mergedRef}
        data-slot="elastic-text"
        className={`${CONTAINER_CLASS} ${className ?? ""}`}
        {...interactionProps}
        {...props}
      >
        {segments.map((segment, index) => (
          <Segment
            // biome-ignore lint/suspicious/noArrayIndexKey: characters are positional
            key={index}
            segment={segment}
            count={segments.length}
            index={index}
            minWeight={minWeight}
            maxWeight={maxWeight}
            reducedMotion={reducedMotion}
            synchronized={mode === "auto" && !!autoSpotlight}
            feedbackBounce={feedbackBounce}
            dramatic={dramatic}
            mode={mode}
            spotlight={autoSpotlight ?? spotlight}
            counterSweep={counterSweep}
            pointerX={pointerX}
            pointerActive={pointerActive}
            getCenter={getCenter}
            radius={radius}
          />
        ))}
      </span>
    );
  },
);
ElasticText.displayName = "ElasticText";

export { ElasticText };
