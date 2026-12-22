import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

/** Last-resort cap: the sequence always leaves, even if `active` never flips. */
const MAX_VISIBLE_MS = 6500;

type OpeningSequenceProps = {
  /** While true the sequence keeps looping. Once false it plays its exit and calls onExited. */
  active: boolean;
  onExited?: () => void;
};

/**
 * Cinematic opening sequence used for application boot and session checks.
 * Renders a full-screen midnight-blue stage with the clapperboard mark,
 * wordmark and a thin brand-accent progress sweep, animated with GSAP.
 */
export function OpeningSequence({ active, onExited }: OpeningSequenceProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const armRef = useRef<SVGGElement>(null);
  const wordmarkRef = useRef<HTMLParagraphElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const sweepRef = useRef<HTMLSpanElement>(null);

  const entranceRef = useRef<gsap.core.Timeline | null>(null);
  const loopsRef = useRef<gsap.core.Animation[]>([]);
  const onExitedRef = useRef(onExited);
  const exitedRef = useRef(false);
  const [forceExit, setForceExit] = useState(false);
  // One-way latch: once the exit starts it must never be undone, otherwise a
  // late `isPending` flip could cancel the fade and leave an invisible
  // full-screen overlay blocking clicks.
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    onExitedRef.current = onExited;
  }, [onExited]);

  useEffect(() => {
    const timer = window.setTimeout(() => setForceExit(true), MAX_VISIBLE_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (active && !forceExit) return;
    setExiting(true);
  }, [active, forceExit]);

  // Entrance + looping clapper / progress animations.
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      const mark = markRef.current;
      const arm = armRef.current;
      const wordmark = wordmarkRef.current;
      const progress = progressRef.current;
      const sweep = sweepRef.current;

      if (!reducedMotion) {
        entranceRef.current = gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .fromTo(rootRef.current, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.out" })
          .fromTo(mark, { opacity: 0, scale: 0.82, y: 10 }, { opacity: 1, scale: 1, y: 0, duration: 0.65 }, 0.08)
          .fromTo(wordmark, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5 }, 0.3)
          .fromTo(
            progress,
            { opacity: 0, scaleX: 0.7 },
            { opacity: 1, scaleX: 1, duration: 0.4, transformOrigin: "center", ease: "power2.out" },
            0.28,
          );
      }

      if (!reducedMotion && arm && mark) {
        loopsRef.current.push(
          gsap
            .timeline({ repeat: -1, repeatDelay: 0.85, delay: 0.6 })
            .to(arm, { rotation: -16, svgOrigin: "9 24", duration: 0.3, ease: "power2.out" })
            .to(arm, { rotation: 0, duration: 0.15, ease: "power4.in" })
            .to(mark, { scale: 1.03, duration: 0.06, ease: "power1.out" }, "-=0.03")
            .to(mark, { scale: 1, duration: 0.4, ease: "power2.out" }),
        );
      }

      if (sweep) {
        if (reducedMotion) {
          gsap.set(sweep, { xPercent: 60 });
        } else {
          gsap.set(sweep, { xPercent: -110 });
          loopsRef.current.push(
            gsap.to(sweep, {
              xPercent: 265,
              duration: 0.95,
              ease: "power1.inOut",
              repeat: -1,
              repeatDelay: 0,
            }),
          );
        }
      }
    }, rootRef);

    return () => {
      loopsRef.current = [];
      entranceRef.current = null;
      ctx.revert();
    };
  }, []);

  // Exit transition once loading finishes.
  useEffect(() => {
    if (!exiting) return;
    const root = rootRef.current;
    if (!root) return;

    const timeline = gsap.timeline({
      defaults: { ease: "power2.in" },
      // Stop the entrance and loops as the exit begins.
      onStart: () => {
        entranceRef.current?.kill();
        loopsRef.current.forEach((animation) => animation.kill());
        loopsRef.current = [];
      },
      onComplete: () => {
        if (exitedRef.current) return;
        exitedRef.current = true;
        onExitedRef.current?.();
      },
    });

    timeline
      .to(armRef.current, { rotation: 0, svgOrigin: "9 24", duration: 0.25, ease: "power2.inOut" }, 0)
      .to([wordmarkRef.current, progressRef.current], { opacity: 0, y: -8, duration: 0.28, stagger: 0.05 })
      .to(markRef.current, { opacity: 0, scale: 1.06, duration: 0.42 }, 0.02)
      .to(root, { opacity: 0, duration: 0.5, ease: "power2.inOut" }, 0.12);

    return () => timeline.kill();
  }, [exiting]);

  return (
    <div
      ref={rootRef}
      className={`opening-sequence${exiting ? " is-exiting" : ""}`}
      role="status"
      aria-label="Loading The Good Films"
      aria-live="polite"
      aria-hidden={exiting ? true : undefined}
    >
      <div className="opening-stage">
        <div ref={markRef} className="opening-mark">
          <svg className="opening-clap" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
            <rect x="7" y="25" width="34" height="15" rx="3" fill="currentColor" />
            <g stroke="var(--primary)" strokeWidth="1.8" strokeLinecap="round">
              <path d="M15 25.5 10.5 32.5" />
              <path d="M24 25.5 19.5 32.5" />
              <path d="M33 25.5 28.5 32.5" />
              <path d="M42 25.5 37.5 32.5" />
            </g>
            <g ref={armRef} className="opening-clap-arm">
              <rect x="7" y="16" width="34" height="7" rx="2" fill="currentColor" />
              <g stroke="var(--primary)" strokeWidth="1.8" strokeLinecap="round">
                <path d="M15 16.5 10.5 22.5" />
                <path d="M24 16.5 19.5 22.5" />
                <path d="M33 16.5 28.5 22.5" />
                <path d="M42 16.5 37.5 22.5" />
              </g>
            </g>
            <circle cx="9" cy="24" r="1.6" fill="var(--primary)" />
          </svg>
        </div>
        <p ref={wordmarkRef} className="opening-wordmark">The Good Films</p>
        <div ref={progressRef} className="opening-progress" aria-hidden="true">
          <span ref={sweepRef} className="opening-progress-sweep" />
        </div>
      </div>
    </div>
  );
}
