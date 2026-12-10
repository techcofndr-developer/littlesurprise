"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChapterOverlayControls } from "./ChapterOverlayControls";
import { KeepsakeBookOverlay } from "./KeepsakeBookOverlay";
import { PersonalLetterModal } from "./PersonalLetterModal";
import { TapestryCanvasStage } from "./TapestryCanvasStage";
import {
  bandOpacity,
  getCameraProjection,
  TIMELINE,
} from "@/lib/yarn/tapestryWorld";
import { clamp01, smoothstep } from "@/lib/yarn/yarnEngine";

export const MadeOfLoveExperience: React.FC = () => {
  const scrollTrackRef = useRef<HTMLDivElement>(null);
  const openingGroupRef = useRef<HTMLDivElement>(null);

  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const hugTargetRef = useRef(0);
  const smoothHugRef = useRef(0);
  const envelopeOpenTargetRef = useRef(0);
  const smoothEnvelopeOpenRef = useRef(0);

  const [progress, setProgress] = useState(0);
  const [viewport, setViewport] = useState({ w: 1440, h: 900 });
  const [reducedMotion, setReducedMotion] = useState(false);

  // Interactive chapter states
  const [activePetal, setActivePetal] = useState<number | null>(null);
  const [touchedBloomId, setTouchedBloomId] = useState<string | null>(null);
  const [touchedBloomLabel, setTouchedBloomLabel] = useState<string | null>(null);
  const [bloomPulseAt, setBloomPulseAt] = useState(0);
  const [bookPageIndex, setBookPageIndex] = useState(0);
  const [bookmarkFlutterAt, setBookmarkFlutterAt] = useState(0);

  const [isHugging, setIsHugging] = useState(false);
  const [hugAmount, setHugAmount] = useState(0);

  const [threadDragOffset, setThreadDragOffset] = useState(0);
  const [envelopeOpenAmount, setEnvelopeOpenAmount] = useState(0);
  const [isLetterOpen, setIsLetterOpen] = useState(false);

  const vibrateTimerRef = useRef<number | null>(null);
  const bloomTimerRef = useRef<number | null>(null);
  const letterTimerRef = useRef<number | null>(null);
  const wheelTargetYRef = useRef(0);
  const wheelActiveRef = useRef(false);

  useEffect(() => {
    const updateViewport = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    updateViewport();
    window.addEventListener("resize", updateViewport);

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onMqChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onMqChange);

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
    let trigger: ScrollTrigger | null = null;

    if (track) {
      trigger = ScrollTrigger.create({
        trigger: track,
        start: "top top",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          targetProgressRef.current = clamp01(self.progress);
        },
      });
    }

    const onWheel = (e: WheelEvent) => {
      if (mq.matches || e.ctrlKey) return;
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest?.('[role="dialog"]')) return;

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (maxScroll <= 0) return;

      e.preventDefault();
      let deltaPx = e.deltaY;
      if (e.deltaMode === 1) deltaPx *= 32;
      else if (e.deltaMode === 2) deltaPx *= window.innerHeight * 0.85;
      deltaPx = Math.max(-240, Math.min(240, deltaPx));

      const base = wheelActiveRef.current ? wheelTargetYRef.current : window.scrollY;
      wheelTargetYRef.current = Math.max(0, Math.min(maxScroll, base + deltaPx * 0.92));
      wheelActiveRef.current = true;
    };

    const cancelWheelMomentum = () => {
      wheelActiveRef.current = false;
      wheelTargetYRef.current = window.scrollY;
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", cancelWheelMomentum, { passive: true });
    window.addEventListener("keydown", cancelWheelMomentum, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const damp = (cur: number, tgt: number, rate: number) =>
        mq.matches ? tgt : cur + (tgt - cur) * (1 - Math.exp(-rate * dt));

      // 0. Buttery inertial wheel smooth scroll (disabled cleanly for reduced-motion or native touch)
      if (wheelActiveRef.current && !mq.matches) {
        const curY = window.scrollY;
        const tgtY = wheelTargetYRef.current;
        const nextY = curY + (tgtY - curY) * (1 - Math.exp(-8.5 * dt));
        if (Math.abs(tgtY - nextY) < 0.45) {
          window.scrollTo(0, Math.round(tgtY));
          wheelActiveRef.current = false;
        } else {
          window.scrollTo(0, nextY);
        }
      }

      // 1. Master scroll progress damping
      const tgtP = targetProgressRef.current;
      const curP = smoothProgressRef.current;
      const nxtP = damp(curP, tgtP, 9.0);
      if (Math.abs(nxtP - curP) > 0.0002) {
        smoothProgressRef.current = nxtP;
        setProgress(nxtP);
      } else if (Math.abs(tgtP - curP) > 0.0002) {
        smoothProgressRef.current = tgtP;
        setProgress(tgtP);
      }

      // 2. Comfort hug damping
      const tgtH = hugTargetRef.current;
      const curH = smoothHugRef.current;
      const nxtH = damp(curH, tgtH, 5.5);
      if (Math.abs(nxtH - curH) > 0.002) {
        smoothHugRef.current = nxtH;
        setHugAmount(nxtH);
      } else if (Math.abs(tgtH - curH) > 0.002) {
        smoothHugRef.current = tgtH;
        setHugAmount(tgtH);
      }

      // 3. Envelope flap open damping
      const tgtE = envelopeOpenTargetRef.current;
      const curE = smoothEnvelopeOpenRef.current;
      const nxtE = damp(curE, tgtE, 7.5);
      if (Math.abs(nxtE - curE) > 0.002) {
        smoothEnvelopeOpenRef.current = nxtE;
        setEnvelopeOpenAmount(nxtE);
      } else if (Math.abs(tgtE - curE) > 0.002) {
        smoothEnvelopeOpenRef.current = tgtE;
        setEnvelopeOpenAmount(tgtE);
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("resize", updateViewport);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", cancelWheelMomentum);
      window.removeEventListener("keydown", cancelWheelMomentum);
      mq.removeEventListener("change", onMqChange);
      cancelAnimationFrame(rafId);
      trigger?.kill();
      if (vibrateTimerRef.current) window.clearInterval(vibrateTimerRef.current);
      if (bloomTimerRef.current) window.clearTimeout(bloomTimerRef.current);
      if (letterTimerRef.current) window.clearTimeout(letterTimerRef.current);
    };
  }, []);

  const scrollToFraction = useCallback(
    (frac: number) => {
      wheelActiveRef.current = false;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({
        top: Math.round(maxScroll * clamp01(frac)),
        behavior: reducedMotion ? "auto" : "smooth",
      });
    },
    [reducedMotion]
  );

  const handleTouchBloom = useCallback((bloomId: string, label: string) => {
    setTouchedBloomId(bloomId);
    setTouchedBloomLabel(label);
    setBloomPulseAt(performance.now());
    if (bloomTimerRef.current) window.clearTimeout(bloomTimerRef.current);
    bloomTimerRef.current = window.setTimeout(() => {
      setTouchedBloomLabel(null);
    }, 2400);
  }, []);

  const handleStartHug = useCallback(() => {
    setIsHugging(true);
    hugTargetRef.current = 1;
    // Gentle optional haptic heartbeat only during explicit user press
    try {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate([32, 110, 32]);
        if (vibrateTimerRef.current) window.clearInterval(vibrateTimerRef.current);
        vibrateTimerRef.current = window.setInterval(() => {
          navigator.vibrate?.([28, 120, 28]);
        }, 1200);
      }
    } catch {
      // Ignore if vibration is unsupported or blocked
    }
  }, []);

  const handleEndHug = useCallback(() => {
    setIsHugging(false);
    hugTargetRef.current = 0;
    if (vibrateTimerRef.current) {
      window.clearInterval(vibrateTimerRef.current);
      vibrateTimerRef.current = null;
    }
    try {
      navigator.vibrate?.(0);
    } catch {
      // ignore
    }
  }, []);

  const openLetterExperience = useCallback(() => {
    envelopeOpenTargetRef.current = 1;
    setThreadDragOffset(28);
    if (letterTimerRef.current) window.clearTimeout(letterTimerRef.current);
    letterTimerRef.current = window.setTimeout(
      () => {
        setIsLetterOpen(true);
      },
      reducedMotion ? 20 : 280
    );
  }, [reducedMotion]);

  const handleReleaseThread = useCallback(
    (didPullFarEnough: boolean) => {
      if (didPullFarEnough) {
        openLetterExperience();
      } else {
        setThreadDragOffset(0);
      }
    },
    [openLetterExperience]
  );

  const handleCloseLetter = useCallback(() => {
    setIsLetterOpen(false);
    setThreadDragOffset(0);
  }, []);

  const handleContinueToFinale = useCallback(() => {
    setIsLetterOpen(false);
    setThreadDragOffset(0);
    scrollToFraction(0.965);
  }, [scrollToFraction]);

  const handleSkipToLetter = useCallback(() => {
    scrollToFraction(0.835);
    window.setTimeout(
      () => {
        openLetterExperience();
      },
      reducedMotion ? 50 : 650
    );
  }, [scrollToFraction, openLetterExperience, reducedMotion]);

  const handleReplay = useCallback(() => {
    setIsLetterOpen(false);
    envelopeOpenTargetRef.current = 0;
    setThreadDragOffset(0);
    setActivePetal(null);
    setBookPageIndex(0);
    scrollToFraction(0);
  }, [scrollToFraction]);

  const projection = getCameraProjection(progress, viewport.w, viewport.h);

  // Keepsake book synchronized opacity & cover open amount during Chapter 5
  const bookOverlayOpacity = bandOpacity(
    progress,
    TIMELINE.bookOpenWindowStart,
    TIMELINE.bookOpenWindowStart + 0.022,
    TIMELINE.bookOpenWindowEnd - 0.02,
    TIMELINE.bookOpenWindowEnd
  );
  const bookOpenAmount = smoothstep(
    TIMELINE.bookOpenWindowStart + 0.005,
    TIMELINE.bookOpenWindowStart + 0.038,
    progress
  );

  return (
    <div
      ref={scrollTrackRef}
      className="relative h-[1050vh] w-full linen-backdrop linen-weave-subtle"
    >
      <section className="fixed inset-0 z-0 h-[100dvh] w-full overflow-hidden">
        {/* Continuous Handcrafted Yarn World Canvas */}
        <TapestryCanvasStage
          progress={progress}
          projection={projection}
          activePetal={activePetal}
          touchedBloomId={touchedBloomId}
          bloomPulseAt={bloomPulseAt}
          hugAmount={hugAmount}
          envelopeOpenAmount={envelopeOpenAmount}
          threadDragOffset={threadDragOffset}
          bookOverlayOpacity={bookOverlayOpacity}
          bookmarkFlutterAt={bookmarkFlutterAt}
        />

        {/* Chapter 5 Interactive 3D Keepsake Book */}
        <KeepsakeBookOverlay
          opacity={bookOverlayOpacity}
          openAmount={bookOpenAmount}
          pageIndex={bookPageIndex}
          onChangePage={setBookPageIndex}
          onTouchBookmark={() => setBookmarkFlutterAt(performance.now())}
          reducedMotion={reducedMotion}
        />

        {/* Editorial Typography & Projected Chapter Touch Targets */}
        <ChapterOverlayControls
          progress={progress}
          projection={projection}
          reducedMotion={reducedMotion}
          openingGroupRef={openingGroupRef}
          activePetal={activePetal}
          onSelectPetal={setActivePetal}
          touchedBloomLabel={touchedBloomLabel}
          onTouchBloom={handleTouchBloom}
          isHugging={isHugging}
          hugAmount={hugAmount}
          onStartHug={handleStartHug}
          onEndHug={handleEndHug}
          threadDragOffset={threadDragOffset}
          onDragThread={setThreadDragOffset}
          onReleaseThread={handleReleaseThread}
          onOpenLetter={openLetterExperience}
          onSkipToLetter={handleSkipToLetter}
          onReplay={handleReplay}
          onGoToComfortCorner={() => scrollToFraction(0.69)}
        />

        {/* Subtle continuous bottom progress thread indicator */}
        {progress > 0.03 && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[2px] bg-[#B98294]/15"
          >
            <div
              style={{ width: `${Math.round(progress * 1000) / 10}%` }}
              className="h-full bg-[#B98294]/65"
            />
          </div>
        )}

        {/* Chapter 7 Typeset Personal Letter */}
        <PersonalLetterModal
          isOpen={isLetterOpen}
          onClose={handleCloseLetter}
          onContinueToFinale={handleContinueToFinale}
        />
      </section>
    </div>
  );
};
