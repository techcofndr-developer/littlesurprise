"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HybridSequenceCanvas } from "@/hybrid/HybridSequenceCanvas";
import {
  OPENING_HERO_ASSET,
  PHASE2_FLOWER_SEQUENCE_ASSET,
} from "@/hybrid/assetRegistry";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export const Phase2FlowerExperience: React.FC = () => {
  const scrollTrackRef = useRef<HTMLDivElement>(null);
  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const [progress, setProgress] = useState(0);
  const [sequenceAvailable, setSequenceAvailable] = useState(true);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const track = scrollTrackRef.current;
    if (!track) return;

    const trigger = ScrollTrigger.create({
      trigger: track,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        targetProgressRef.current = clamp01(self.progress);
      },
    });

    // Smooth damped RAF interpolation to eliminate mouse-wheel notch snapping
    let rafId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const target = targetProgressRef.current;
      const current = smoothProgressRef.current;
      const alpha = 1 - Math.exp(-12 * dt);
      const next = current + (target - current) * alpha;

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
      cancelAnimationFrame(rafId);
      trigger.kill();
    };
  }, []);

  // 0-10%: Opening screen preserved + subtle parallax
  const heroParallax = smoothstep(0.0, 0.24, progress);
  // 12-26%: Opening text exits smoothly
  const textExit = smoothstep(0.12, 0.25, progress);
  // 12-27%: Right-60% hero stage glides centered & pushes in toward yarn ball
  const macroExpand = smoothstep(0.12, 0.27, progress);
  // 22-29.5%: Sequential sunlit mist rack-focus transition (prevents double-hook ghosting)
  const layer1Opacity = sequenceAvailable ? 1 - smoothstep(0.22, 0.262, progress) : 1;
  const seqFade = sequenceAvailable ? smoothstep(0.248, 0.298, progress) : 0;
  const bridgePeak = sequenceAvailable
    ? Math.sin(clamp01((progress - 0.22) / 0.08) * Math.PI)
    : 0;
  const rackBlurPx = bridgePeak * 4.5;

  // Macro push-in & pan on hero photo toward yarn ball center as it softens into light
  const heroZoom = 1 + macroExpand * 0.38;
  const heroPanX = -macroExpand * 0.055;
  const heroPanY = -macroExpand * 0.075;

  // Sequence runs smoothly across 27% -> 92% so 0-27% bridges cleanly & 92-100% lingers on completed bloom
  const sequenceProgress = clamp01((progress - 0.27) / 0.65);
  // Subtle pull-back at bloom completion (86% -> 100%)
  const seqZoom = 1.03 - smoothstep(0.86, 0.99, progress) * 0.05;

  // Final completion reveal (88% -> 100%)
  const completionReveal = smoothstep(0.88, 0.96, progress);

  return (
    <div ref={scrollTrackRef} className="relative h-[460vh] w-full linen-backdrop">
      <section className="fixed inset-0 z-0 flex h-screen w-full items-center overflow-hidden linen-backdrop">
        {/* Layer 1: Approved Opening Composition (0% -> 26.2%) */}
        <div
          style={{
            opacity: layer1Opacity,
            filter: rackBlurPx > 0.1 ? `blur(${rackBlurPx.toFixed(2)}px)` : undefined,
          }}
          className="relative mx-auto flex h-full w-full max-w-[1380px] flex-col justify-center gap-8 px-6 py-10 sm:px-10 sm:py-12 lg:flex-row lg:items-center lg:gap-8 lg:px-16 lg:py-0 xl:px-24"
        >
          {/* Left 40% (Desktop) / Top Editorial Block (Mobile) */}
          <div
            style={{
              opacity: 1 - textExit,
              transform: `translate3d(0, ${-textExit * 26}px, 0)`,
            }}
            aria-hidden={textExit > 0.95}
            className={`z-10 flex w-full flex-col justify-center lg:w-[40%] lg:pr-6 ${
              textExit > 0.95 ? "pointer-events-none" : ""
            }`}
          >
            <p className="font-sans text-[11px] font-medium uppercase tracking-[0.26em] text-[#7A4D5F] sm:text-xs">
              A LITTLE SOMETHING FOR YOU
            </p>

            <h1 className="mt-4 font-serif text-[2.95rem] font-normal leading-[1.03] tracking-[-0.02em] text-[#361B28] sm:text-[3.85rem] lg:mt-6 lg:text-[4.45rem] xl:text-[4.95rem]">
              Hey, my love.
            </h1>

            <div className="mt-4 max-w-[32ch] space-y-1.5 font-sans text-[15.5px] font-normal leading-[1.68] text-[#52303F] sm:text-[17px] lg:mt-7">
              <p>I started making something for you.</p>
              <p>But you&apos;ll have to help me finish it.</p>
            </div>

            <div className="mt-7 flex items-center gap-3.5 lg:mt-14">
              <span
                aria-hidden="true"
                className="relative flex h-8 w-px items-start justify-center bg-[#C9A0AE]/55"
              >
                <span className="scroll-hairline h-5 w-px bg-[#6D4153]" />
              </span>
              <span className="font-sans text-xs font-normal tracking-[0.04em] text-[#6D4153]">
                Scroll slowly. There&apos;s no rush.
              </span>
            </div>
          </div>

          {/* Right 60% (Desktop) / Stacked Visual (Mobile) -> glides centered into macro push-in */}
          <div
            className="macro-stage-transform relative flex w-full items-center justify-center lg:w-[60%]"
            style={{ "--macro-expand": macroExpand } as React.CSSProperties}
          >
            <div className="relative h-[44vh] min-h-[290px] max-h-[420px] w-full max-w-[440px] lg:h-[82vh] lg:min-h-[520px] lg:max-h-[760px] lg:max-w-none">
              <HybridSequenceCanvas
                asset={OPENING_HERO_ASSET}
                progress={progress / 0.3}
                parallaxAmount={heroParallax}
                zoom={heroZoom}
                panX={heroPanX}
                panY={heroPanY}
                featherMode="radial"
              />
            </div>
          </div>
        </div>

        {/* Layer 2: Full-Screen Centered Macro Crochet Sequence (24% -> 100%) */}
        <div
          style={{
            opacity: seqFade,
            filter: rackBlurPx > 0.1 ? `blur(${rackBlurPx.toFixed(2)}px)` : undefined,
            pointerEvents: seqFade > 0.1 ? "auto" : "none",
          }}
          className="absolute inset-0 flex flex-col items-center justify-center px-3 sm:px-8 lg:px-14"
        >
          <div className="relative flex w-full max-w-[1080px] items-center justify-center">
            <div className="aspect-video w-full max-h-[68vh]">
              <HybridSequenceCanvas
                asset={PHASE2_FLOWER_SEQUENCE_ASSET}
                progress={sequenceProgress}
                zoom={seqZoom}
                featherMode="wide-ellipse"
                onAvailabilityChange={setSequenceAvailable}
              />
            </div>
          </div>
        </div>

        {/* Completion Message Reveal (88% -> 100%) in clean lower linen band */}
        {completionReveal > 0.01 && (
          <div
            style={{
              opacity: completionReveal,
              transform: `translate3d(0, ${(1 - completionReveal) * 14}px, 0)`,
            }}
            className="pointer-events-none absolute inset-x-0 bottom-7 z-20 flex flex-col items-center px-6 text-center sm:bottom-10"
          >
            <p className="font-serif text-[1.65rem] font-normal leading-snug tracking-[-0.01em] text-[#361B28] sm:text-[2.15rem]">
              A little flower for my favourite person.
            </p>
            <p className="mt-1.5 max-w-md font-sans text-xs font-normal leading-relaxed tracking-[0.02em] text-[#52303F] sm:text-sm">
              Because even on your difficult days, you deserve beautiful things.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
