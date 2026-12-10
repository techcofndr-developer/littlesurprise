"use client";

import React from "react";
import { BOOK_PAGES } from "@/lib/experienceConfig";

interface PoeticStoryOverlaysProps {
  progress: number;
  letterOpen: boolean;
  hugCount: number;
  onTriggerHug: () => void;
  onOpenLetter: () => void;
}

function windowOpacity(p: number, start: number, fadeInEnd: number, fadeOutStart: number, end: number): number {
  if (p < start || p > end) return 0;
  if (p < fadeInEnd) return (p - start) / Math.max(0.001, fadeInEnd - start);
  if (p > fadeOutStart) return (end - p) / Math.max(0.001, end - fadeOutStart);
  return 1;
}

export const PoeticStoryOverlays: React.FC<PoeticStoryOverlaysProps> = ({
  progress,
  letterOpen,
  hugCount,
  onTriggerHug,
  onOpenLetter,
}) => {
  const opOpening = windowOpacity(progress, 0.0, 0.005, 0.048, 0.068);
  const opFlower = windowOpacity(progress, 0.135, 0.145, 0.172, 0.186);
  const opBouquet = windowOpacity(progress, 0.222, 0.232, 0.252, 0.268);
  const opBookIntro = windowOpacity(progress, 0.312, 0.322, 0.338, 0.348);

  // Subtle mobile-readable echo of the open book page line
  const activeBookPageIndex =
    progress >= 0.342 && progress <= 0.425
      ? Math.min(4, Math.max(0, Math.floor(((progress - 0.342) / (0.422 - 0.342)) * 5)))
      : -1;
  const opBookCaption =
    activeBookPageIndex >= 0
      ? windowOpacity(progress, 0.342, 0.35, 0.415, 0.428)
      : 0;

  const opUs1 = windowOpacity(progress, 0.542, 0.552, 0.568, 0.578);
  const opUs2 = windowOpacity(progress, 0.572, 0.58, 0.598, 0.608);
  const showHugHint = progress >= 0.565 && progress <= 0.608;

  const opComfort1 = windowOpacity(progress, 0.732, 0.742, 0.758, 0.768);
  const opComfort2 = windowOpacity(progress, 0.754, 0.762, 0.78, 0.794);

  const opReveal1 = windowOpacity(progress, 0.848, 0.86, 0.882, 0.892);
  const opReveal2 = windowOpacity(progress, 0.894, 0.904, 0.922, 0.935);

  const opSecret = !letterOpen
    ? windowOpacity(progress, 0.945, 0.96, 1.0, 1.01)
    : 0;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between px-6 py-10 sm:px-12 sm:py-14">
      {/* Top poetic zone */}
      <div className="relative flex min-h-[120px] items-start justify-center pt-4">
        {opOpening > 0.01 && (
          <div
            style={{ opacity: opOpening }}
            className="max-w-md text-center transition-opacity duration-300"
          >
            <p className="font-hand text-3xl leading-snug text-[#52323E] sm:text-4xl">
              Hey, you. I started making something for you.
            </p>
            <p className="mt-2 font-serif text-sm tracking-wide text-[#844C60]/80 sm:text-base">
              Scroll slowly. There&apos;s no rush.
            </p>
          </div>
        )}

        {opFlower > 0.01 && (
          <p
            style={{ opacity: opFlower }}
            className="max-w-lg text-center font-hand text-3xl text-[#52323E] sm:text-4xl"
          >
            I wanted to give you something beautiful today.
          </p>
        )}

        {opBouquet > 0.01 && (
          <p
            style={{ opacity: opBouquet }}
            className="max-w-lg text-center font-hand text-3xl text-[#52323E] sm:text-4xl"
          >
            Real flowers eventually fade. These are yours forever.
          </p>
        )}

        {opBookIntro > 0.01 && (
          <p
            style={{ opacity: opBookIntro }}
            className="max-w-lg text-center font-hand text-3xl text-[#52323E] sm:text-4xl"
          >
            If my life were a book...
          </p>
        )}

        {opUs1 > 0.01 && (
          <p
            style={{ opacity: opUs1 }}
            className="max-w-lg text-center font-hand text-3xl text-[#52323E] sm:text-4xl"
          >
            I wish I could be there right now.
          </p>
        )}

        {opUs2 > 0.01 && (
          <p
            style={{ opacity: opUs2 }}
            className="max-w-xl text-center font-hand text-3xl text-[#52323E] sm:text-4xl"
          >
            Not to tell you to feel better. Just to be with you.
          </p>
        )}

        {opComfort1 > 0.01 && (
          <p
            style={{ opacity: opComfort1 }}
            className="max-w-lg text-center font-hand text-3xl text-[#52323E] sm:text-4xl"
          >
            You&apos;ve done enough today, baby.
          </p>
        )}

        {opComfort2 > 0.01 && (
          <p
            style={{ opacity: opComfort2 }}
            className="max-w-lg text-center font-hand text-3xl text-[#52323E] sm:text-4xl"
          >
            You can rest now.
          </p>
        )}

        {opReveal1 > 0.01 && (
          <p
            style={{ opacity: opReveal1 }}
            className="max-w-lg text-center font-hand text-3xl text-[#52323E] sm:text-4xl"
          >
            Every little stitch was for you.
          </p>
        )}

        {opReveal2 > 0.01 && (
          <p
            style={{ opacity: opReveal2 }}
            className="max-w-2xl text-center font-hand text-3xl leading-snug text-[#52323E] sm:text-4xl"
          >
            And if love could be made into something you could hold, I hope it would feel like this.
          </p>
        )}
      </div>

      {/* Bottom whisper / gentle interaction zone */}
      <div className="flex flex-col items-center justify-end pb-4">
        {opBookCaption > 0.01 && activeBookPageIndex >= 0 && (
          <p
            style={{ opacity: opBookCaption }}
            className="max-w-md rounded-full bg-[#FFF5E8]/80 px-5 py-2 text-center font-serif text-sm italic text-[#52323E] shadow-sm backdrop-blur-sm sm:hidden"
          >
            &ldquo;{BOOK_PAGES[activeBookPageIndex].line}&rdquo;
          </p>
        )}

        {showHugHint && (
          <button
            type="button"
            onClick={onTriggerHug}
            className="pointer-events-auto rounded-full border border-[#D89AA8]/50 bg-[#FFF5E8]/85 px-5 py-2 font-serif text-sm text-[#844C60] shadow-sm backdrop-blur-sm transition hover:bg-[#F5DCE4]/90 active:scale-95"
          >
            {hugCount > 0 ? "Hold a little longer ♥" : "Tap us for another hug"}
          </button>
        )}

        {opSecret > 0.01 && (
          <div style={{ opacity: opSecret }} className="flex flex-col items-center gap-3 text-center">
            <p className="font-hand text-3xl text-[#52323E] sm:text-4xl">
              Wait... there&apos;s one more thing.
            </p>
            <button
              type="button"
              onClick={onOpenLetter}
              className="pointer-events-auto rounded-full border border-[#844C60]/40 bg-[#FFF5E8]/90 px-6 py-2.5 font-serif text-sm tracking-wide text-[#844C60] shadow-sm backdrop-blur-sm transition hover:bg-[#F5DCE4] active:scale-95"
            >
              Pull the loose thread
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
