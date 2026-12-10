"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HybridSequenceCanvas } from "@/hybrid/HybridSequenceCanvas";
import { PHASE2_FLOWER_SEQUENCE_ASSET } from "@/hybrid/assetRegistry";
import { ScrollYarnStrand } from "./ScrollYarnStrand";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function bandOpacity(p: number, start: number, inEnd: number, outStart: number, end: number): number {
  if (p < start || p > end) return 0;
  if (p < inEnd) return smoothstep(start, inEnd, p);
  if (p > outStart) return 1 - smoothstep(outStart, end, p);
  return 1;
}

export const Phase2FlowerExperience: React.FC = () => {
  const scrollTrackRef = useRef<HTMLDivElement>(null);
  const openingGroupRef = useRef<HTMLDivElement>(null);
  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const [progress, setProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);

    // Subtle opening entrance animation only on elements when motion is allowed
    if (!mq.matches && openingGroupRef.current) {
      gsap.fromTo(
        openingGroupRef.current.children,
        { y: 10, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          stagger: 0.1,
          ease: "power2.out",
          clearProps: "transform,opacity",
        }
      );
    }

    gsap.registerPlugin(ScrollTrigger);
    const track = scrollTrackRef.current;
    if (!track) {
      return () => mq.removeEventListener("change", onChange);
    }

    const trigger = ScrollTrigger.create({
      trigger: track,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        targetProgressRef.current = clamp01(self.progress);
      },
    });

    // Smooth damped RAF interpolation (instantaneous when reduced-motion is preferred)
    let rafId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const target = targetProgressRef.current;
      const current = smoothProgressRef.current;
      const next = mq.matches
        ? target
        : current + (target - current) * (1 - Math.exp(-13 * dt));

      if (Math.abs(next - current) > 0.00025) {
        smoothProgressRef.current = next;
        setProgress(next);
      } else if (Math.abs(target - current) > 0.00025) {
        smoothProgressRef.current = target;
        setProgress(target);
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      mq.removeEventListener("change", onChange);
      cancelAnimationFrame(rafId);
      trigger.kill();
    };
  }, []);

  const handleSkipToMessage = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({
      top: Math.round(maxScroll * 0.96),
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  // Phase 1: Minimalist Opening Typography (exits smoothly 6% -> 18%)
  const openingExit = smoothstep(0.06, 0.18, progress);
  const openingOpacity = 1 - openingExit;

  // Phase 2: Emerging Yarn Strand from below viewport (7% -> 24%, dissolves cleanly 24% -> 29%)
  const strandDraw = smoothstep(0.07, 0.24, progress);
  const strandOpacity = 1 - smoothstep(0.24, 0.285, progress);
  const transitionPhraseOpacity = bandOpacity(progress, 0.115, 0.16, 0.215, 0.255);

  // Phase 3: Crochet Construction Sequence (fades in smoothly 24.5% -> 31%, constructs 28% -> 88%)
  const sequenceOpacity = smoothstep(0.245, 0.31, progress);
  const sequenceProgress = clamp01((progress - 0.28) / 0.6);
  const sequenceZoom = 1.02 - smoothstep(0.85, 0.99, progress) * 0.04;

  // Completion Message Reveal (88% -> 100%)
  const completionReveal = smoothstep(0.88, 0.96, progress);

  return (
    <div ref={scrollTrackRef} className="relative h-[340vh] w-full linen-backdrop">
      <section className="fixed inset-0 z-0 flex h-[100dvh] w-full items-center justify-center overflow-hidden linen-backdrop">
        {/* 1. Minimalist Love-Letter Opening (0% -> 18%) — ZERO crochet or photos visible */}
        {openingOpacity > 0.005 && (
          <div
            style={{
              opacity: openingOpacity,
              transform: reducedMotion
                ? undefined
                : `translate3d(0, ${-openingExit * 28}px, 0)`,
            }}
            aria-hidden={openingOpacity < 0.05}
            className="relative z-20 flex h-full w-full max-w-2xl flex-col items-center justify-between px-6 py-12 text-center sm:py-16"
          >
            <div aria-hidden="true" className="h-4" />

            <div ref={openingGroupRef} className="flex flex-col items-center">
              <p className="font-sans text-[11px] font-medium uppercase tracking-[0.28em] text-[#7A4D5F] sm:text-xs">
                FOR YOU, ALWAYS
              </p>

              <h1
                style={{ fontSize: "clamp(2.65rem, 6.2vw, 4.85rem)" }}
                className="mt-5 font-serif font-normal leading-[1.03] tracking-[-0.02em] text-[#361B28]"
              >
                Hey, my love.
              </h1>

              <div
                style={{ fontSize: "clamp(1rem, 1.45vw, 1.15rem)" }}
                className="mt-6 max-w-[34ch] space-y-1.5 font-sans font-normal leading-[1.7] text-[#52303F]"
              >
                <p>I know today might not be the easiest.</p>
                <p>So I made you a little something.</p>
              </div>

              <p
                style={{ fontSize: "clamp(1rem, 1.35vw, 1.18rem)" }}
                className="mt-5 font-serif italic text-[#7A4D5F]"
              >
                Something you won&apos;t see coming.
              </p>
            </div>

            {/* Minimal downward scroll cue */}
            <div className="flex flex-col items-center gap-3 pb-2">
              <span className="font-sans text-xs font-normal tracking-[0.05em] text-[#6D4153]">
                Scroll whenever you&apos;re ready.
              </span>
              <span
                aria-hidden="true"
                className="flex flex-col items-center"
              >
                <span
                  className={`h-7 w-px bg-[#7A4D5F]/60 ${
                    reducedMotion ? "" : "scroll-hairline"
                  }`}
                />
                <svg
                  width="10"
                  height="6"
                  viewBox="0 0 10 6"
                  fill="none"
                  className="mt-0.5 text-[#7A4D5F]/75"
                >
                  <path
                    d="M1 1L5 5L9 1"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
          </div>
        )}

        {/* 2. Shared Centered 1280x720 Stage (Mounted early so all 135 WebP frames preload invisibly during opening) */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-3 sm:px-8 lg:px-14">
          <div className="relative aspect-video w-full max-w-[1080px] max-h-[68vh]">
            {/* Preloaded & Scroll-Controlled Crochet Construction Sequence (hidden completely until progress >= 0.24) */}
            <div
              className="absolute inset-0"
              style={{ opacity: sequenceOpacity }}
            >
              <HybridSequenceCanvas
                asset={PHASE2_FLOWER_SEQUENCE_ASSET}
                progress={sequenceProgress}
                zoom={sequenceZoom}
                featherMode="wide-ellipse"
              />
            </div>

            {/* Tactile Dusty-Pink Yarn Strand rising from below viewport into exact frame_0001 strand position */}
            <div className="absolute inset-0">
              <ScrollYarnStrand
                drawProgress={strandDraw}
                opacity={strandOpacity}
              />
            </div>
          </div>
        </div>

        {/* Transition Whisper Text above the emerging yarn strand */}
        {transitionPhraseOpacity > 0.01 && (
          <div
            style={{ opacity: transitionPhraseOpacity }}
            className="pointer-events-none absolute inset-x-0 top-[9vh] z-20 flex justify-center px-6 text-center sm:top-[11vh]"
          >
            <p
              style={{ fontSize: "clamp(1.45rem, 3vw, 2.2rem)" }}
              className="font-serif italic text-[#361B28]"
            >
              Everything beautiful starts somewhere.
            </p>
          </div>
        )}

        {/* Completion Reveal Text below completed flower */}
        {completionReveal > 0.01 && (
          <div
            style={{
              opacity: completionReveal,
              transform: reducedMotion
                ? undefined
                : `translate3d(0, ${(1 - completionReveal) * 14}px, 0)`,
            }}
            className="pointer-events-none absolute inset-x-0 bottom-8 z-20 flex flex-col items-center px-6 text-center sm:bottom-11"
          >
            <p
              style={{ fontSize: "clamp(1.65rem, 3.2vw, 2.3rem)" }}
              className="font-serif font-normal leading-snug tracking-[-0.01em] text-[#361B28]"
            >
              Oh, look what you made.
            </p>
            <p
              style={{ fontSize: "clamp(0.95rem, 1.3vw, 1.08rem)" }}
              className="mt-1.5 font-sans font-normal tracking-[0.02em] text-[#52303F]"
            >
              A little flower, just for you.
            </p>
          </div>
        )}

        {/* Discreet accessibility shortcut to skip directly to the comforting message */}
        {progress < 0.86 && (
          <button
            type="button"
            onClick={handleSkipToMessage}
            className="fixed bottom-5 right-5 z-30 font-sans text-[11px] tracking-[0.04em] text-[#7A4D5F]/70 underline-offset-4 transition hover:text-[#361B28] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7A4D5F] sm:bottom-7 sm:right-8"
          >
            Skip to message
          </button>
        )}
      </section>
    </div>
  );
};
