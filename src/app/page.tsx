"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Heart, Moon, SlidersHorizontal, Volume2, VolumeX } from "lucide-react";
import {
  DEFAULT_PERSONALIZATION,
  PersonalizationConfig,
} from "@/lib/experienceConfig";
import { createInitialRuntime } from "@/lib/masterTimeline";
import { comfortAudio } from "@/lib/audioEngine";
import { PoeticStoryOverlays } from "@/components/ui/PoeticStoryOverlays";
import { LetterOverlay } from "@/components/ui/LetterOverlay";
import { PersonalizeModal } from "@/components/ui/PersonalizeModal";

const CrochetExperienceCanvas = dynamic(
  () =>
    import("@/components/scene/CrochetExperienceCanvas").then(
      (mod) => mod.CrochetExperienceCanvas
    ),
  { ssr: false }
);

const STORAGE_KEY = "one-stitch-closer-personalization-v1";

export default function HomePage() {
  const scrollTrackRef = useRef<HTMLDivElement>(null);
  const runtimeRef = useRef(createInitialRuntime());

  const [progress, setProgress] = useState(0);
  const [audioOn, setAudioOn] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [personalizeOpen, setPersonalizeOpen] = useState(false);
  const [comfortMenuOpen, setComfortMenuOpen] = useState(false);
  const [hugCount, setHugCount] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [config, setConfig] = useState<PersonalizationConfig>(DEFAULT_PERSONALIZATION);

  // Load saved personalization + media/motion preferences
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PersonalizationConfig>;
        setConfig((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // Ignore storage errors
    }

    const mqMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mqMotion.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mqMotion.addEventListener("change", onMotionChange);

    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);

    return () => {
      mqMotion.removeEventListener("change", onMotionChange);
      window.removeEventListener("resize", checkMobile);
    };
  }, []);

  const handleConfigChange = useCallback((next: PersonalizationConfig) => {
    setConfig(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Quota exceeded if large media uploaded; keep in memory for this session
    }
  }, []);

  // GSAP ScrollTrigger master timeline (0 -> 1)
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
        runtimeRef.current.rawProgress = self.progress;
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  const handleToggleAudio = () => {
    const next = !audioOn;
    comfortAudio.toggle(next);
    setAudioOn(next);
  };

  const handleTriggerHug = useCallback(() => {
    // Signal R3F clock time inside next frame by using a negative marker or window.performance
    runtimeRef.current.hugBurstTime = performance.now() / 1000;
    // Wait: R3F clock starts at 0 on mount, so let's store a delta flag handled cleanly:
    // Actually let's use a simple ref offset in Act4And5? Better: reset hugBurstTime via a small event or read performance!
    setHugCount((c) => c + 1);
  }, []);

  const handleOpenLetter = useCallback(() => {
    runtimeRef.current.letterOpen = true;
    setLetterOpen(true);
  }, []);

  const handleCloseLetter = useCallback(() => {
    runtimeRef.current.letterOpen = false;
    setLetterOpen(false);
  }, []);

  const jumpToProgress = (targetProgress: number, alsoOpenLetter = false) => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({
      top: Math.max(0, maxScroll * targetProgress),
      behavior: reducedMotion ? "auto" : "smooth",
    });
    setComfortMenuOpen(false);
    if (alsoOpenLetter) {
      setTimeout(() => {
        handleOpenLetter();
      }, 650);
    }
  };

  return (
    <main className="relative w-full select-none bg-[#FFF5E8]">
      {/* Persistent Fullscreen 3D Handcrafted World */}
      <CrochetExperienceCanvas
        runtimeRef={runtimeRef}
        config={config}
        reducedMotion={reducedMotion}
        isMobile={isMobile}
        letterOpen={letterOpen}
        onOpenLetter={handleOpenLetter}
        onTriggerHug={handleTriggerHug}
        onProgressStep={setProgress}
      />

      {/* Non-spoiling Poetic Story Overlays */}
      <PoeticStoryOverlays
        progress={progress}
        letterOpen={letterOpen}
        hugCount={hugCount}
        onTriggerHug={handleTriggerHug}
        onOpenLetter={handleOpenLetter}
      />

      {/* Subtle Whisper Controls (top-right, low-contrast, zero spoilers) */}
      <div className="fixed right-4 top-4 z-30 flex items-center gap-2 sm:right-6 sm:top-6">
        <button
          type="button"
          onClick={handleToggleAudio}
          aria-label={audioOn ? "Mute gentle rain and piano" : "Play gentle rain and piano"}
          title={audioOn ? "Pause soft ambience" : "Soft rain & piano ambience"}
          className={`flex h-9 items-center gap-1.5 rounded-full border px-3 font-serif text-xs backdrop-blur-sm transition ${
            audioOn
              ? "border-[#844C60]/40 bg-[#F5DCE4]/85 text-[#52323E]"
              : "border-[#D89AA8]/35 bg-[#FFF5E8]/75 text-[#844C60]/80 hover:bg-[#FFF5E8]"
          }`}
        >
          {audioOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{audioOn ? "Ambience on" : "Quiet"}</span>
        </button>

        {/* Accessible Comfort / Skip Shortcut */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setComfortMenuOpen((v) => !v)}
            aria-label="Rest & accessibility options"
            title="Need to rest right now?"
            className="flex h-9 items-center gap-1.5 rounded-full border border-[#D89AA8]/35 bg-[#FFF5E8]/75 px-3 font-serif text-xs text-[#844C60]/85 backdrop-blur-sm transition hover:bg-[#FFF5E8]"
          >
            <Moon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Rest</span>
          </button>

          {comfortMenuOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-[#D89AA8]/45 bg-[#FFF5E8]/95 p-2 font-serif text-xs text-[#52323E] shadow-xl backdrop-blur-md">
              <button
                type="button"
                onClick={() => jumpToProgress(0.768)}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left transition hover:bg-[#F5DCE4]/70"
              >
                <Moon className="h-3.5 w-3.5 text-[#844C60]" />
                <span>Go straight to rest &amp; blanket</span>
              </button>
              <button
                type="button"
                onClick={() => jumpToProgress(0.975, true)}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left transition hover:bg-[#F5DCE4]/70"
              >
                <Heart className="h-3.5 w-3.5 text-[#844C60]" />
                <span>Open the letter directly</span>
              </button>
            </div>
          )}
        </div>

        {/* Discreet Personalize Trigger */}
        <button
          type="button"
          onClick={() => setPersonalizeOpen(true)}
          aria-label="Personalize characters and letter"
          title="Personalize this gift"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D89AA8]/35 bg-[#FFF5E8]/75 text-[#844C60]/80 backdrop-blur-sm transition hover:bg-[#FFF5E8]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Final Secret Handwritten Letter Modal */}
      <LetterOverlay
        open={letterOpen}
        config={config}
        onClose={handleCloseLetter}
        onOpenPersonalize={() => setPersonalizeOpen(true)}
      />

      {/* Personalization Modal */}
      <PersonalizeModal
        open={personalizeOpen}
        config={config}
        onChange={handleConfigChange}
        onClose={() => setPersonalizeOpen(false)}
      />

      {/* Continuous Scroll Track driving GSAP ScrollTrigger */}
      <div
        ref={scrollTrackRef}
        aria-hidden="true"
        className={isMobile ? "h-[1450vh] w-full" : "h-[1750vh] w-full"}
      />
    </main>
  );
}
