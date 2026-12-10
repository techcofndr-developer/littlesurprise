"use client";

import React, { useRef } from "react";
import { LOVE_STORY_CONFIG } from "@/config/loveStoryConfig";
import {
  bandOpacity,
  CameraProjection,
  getTapestryWorld,
  segProgress,
  TIMELINE,
  worldToScreen,
} from "@/lib/yarn/tapestryWorld";
import { smoothstep } from "@/lib/yarn/yarnEngine";

interface ChapterOverlayControlsProps {
  progress: number;
  projection: CameraProjection;
  reducedMotion: boolean;
  openingGroupRef: React.RefObject<HTMLDivElement | null>;
  activePetal: number | null;
  onSelectPetal: (index: number | null) => void;
  touchedBloomLabel: string | null;
  onTouchBloom: (bloomId: string, label: string) => void;
  isHugging: boolean;
  hugAmount: number;
  onStartHug: () => void;
  onEndHug: () => void;
  threadDragOffset: number;
  onDragThread: (worldDeltaY: number) => void;
  onReleaseThread: (didPullFarEnough: boolean) => void;
  onOpenLetter: () => void;
  onSkipToLetter: () => void;
  onReplay: () => void;
  onGoToComfortCorner: () => void;
}

export const ChapterOverlayControls: React.FC<ChapterOverlayControlsProps> = ({
  progress,
  projection,
  reducedMotion,
  openingGroupRef,
  activePetal,
  onSelectPetal,
  touchedBloomLabel,
  onTouchBloom,
  isHugging,
  hugAmount,
  onStartHug,
  onEndHug,
  onDragThread,
  onReleaseThread,
  onOpenLetter,
  onSkipToLetter,
  onReplay,
  onGoToComfortCorner,
}) => {
  const world = getTapestryWorld();

  // Drag tracking for envelope loose thread
  const dragStartY = useRef<number | null>(null);
  const maxDraggedPx = useRef(0);

  // Opacity envelopes synchronized with camera & stitch timeline
  const openingExit = smoothstep(0.032, 0.085, progress);
  const openingOpacity = 1 - openingExit;

  const threadCaptionOpacity = bandOpacity(progress, 0.072, 0.098, 0.128, 0.155);

  const flowerP = segProgress(progress, TIMELINE.flowerStart, TIMELINE.flowerEnd);
  const flowerCaptionOpacity = bandOpacity(progress, 0.21, 0.236, 0.264, 0.288);
  const flowerInteractiveReady = flowerP > 0.94 && progress < 0.282;

  const bouquetP = segProgress(progress, TIMELINE.bouquetStart, TIMELINE.bouquetEnd);
  const bouquetCaptionOpacity = bandOpacity(progress, 0.35, 0.376, 0.402, 0.425);
  const bouquetInteractiveReady = bouquetP > 0.85 && progress >= 0.32 && progress < 0.422;

  const comfortOpacity = bandOpacity(progress, 0.642, 0.672, 0.715, 0.742);
  const envelopeOpacity = bandOpacity(progress, 0.785, 0.812, 0.852, 0.875);
  const finaleOpacity = smoothstep(0.925, 0.96, progress);

  const cfg = LOVE_STORY_CONFIG;

  return (
    <>
      {/* ------------------------------------------------------------------ */}
      {/* CHAPTER 1 — MINIMALIST OPENING (NO ARTWORK INITIALLY)              */}
      {/* ------------------------------------------------------------------ */}
      {openingOpacity > 0.005 && (
        <div
          style={{
            opacity: openingOpacity,
            transform: reducedMotion
              ? undefined
              : `translate3d(0, ${-openingExit * 26}px, 0)`,
          }}
          aria-hidden={openingOpacity < 0.08}
          className="fixed inset-0 z-20 flex flex-col items-center justify-between px-6 py-12 text-center sm:py-16"
        >
          <div aria-hidden="true" className="h-4" />

          <div ref={openingGroupRef} className="flex max-w-2xl flex-col items-center">
            <p className="font-sans text-[11px] font-medium uppercase tracking-[0.28em] text-[#6F4E5D] sm:text-xs">
              {cfg.opening.eyebrow}
            </p>

            <h1
              style={{ fontSize: "clamp(2.65rem, 6.2vw, 4.85rem)" }}
              className="mt-5 font-serif font-normal leading-[1.03] tracking-[-0.02em] text-[#402632]"
            >
              {cfg.opening.headline}
            </h1>

            <div
              style={{ fontSize: "clamp(1rem, 1.45vw, 1.15rem)" }}
              className="mt-6 max-w-[34ch] space-y-1.5 font-sans font-normal leading-[1.7] text-[#402632]/85"
            >
              {cfg.opening.bodyLines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>

            <p
              style={{ fontSize: "clamp(1.02rem, 1.38vw, 1.2rem)" }}
              className="mt-5 font-serif italic text-[#8F5A6B]"
            >
              {cfg.opening.whisper}
            </p>
          </div>

          {/* Minimal gently animated downward scroll cue */}
          <div className="flex flex-col items-center gap-3 pb-2">
            <span className="font-sans text-xs font-normal tracking-[0.05em] text-[#6F4E5D]">
              {cfg.opening.scrollCue}
            </span>
            <span aria-hidden="true" className="flex flex-col items-center">
              <span
                className={`h-7 w-px bg-[#8F5A6B]/60 ${
                  reducedMotion ? "" : "scroll-hairline"
                }`}
              />
              <svg
                width="10"
                height="6"
                viewBox="0 0 10 6"
                fill="none"
                className="mt-0.5 text-[#8F5A6B]/75"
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

      {/* ------------------------------------------------------------------ */}
      {/* CHAPTER 2 — ONE LITTLE THREAD                                      */}
      {/* ------------------------------------------------------------------ */}
      {threadCaptionOpacity > 0.01 && (
        <div
          style={{ opacity: threadCaptionOpacity }}
          className="pointer-events-none fixed inset-x-0 top-[9vh] z-20 flex justify-center px-6 text-center sm:top-[11vh]"
        >
          <p
            style={{ fontSize: "clamp(1.45rem, 3vw, 2.2rem)" }}
            className="font-serif italic text-[#402632]"
          >
            {cfg.thread.caption}
          </p>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* CHAPTER 3 — FIRST CROCHET FLOWER + 5 INTERACTIVE PETALS            */}
      {/* ------------------------------------------------------------------ */}
      {flowerInteractiveReady && (
        <div className="fixed inset-0 z-20 pointer-events-none">
          {world.heroFlower.petals.map((petal) => {
            const ptWorld = {
              x: petal.centerPoint.x * 0.55 + petal.tipPoint.x * 0.45,
              y: petal.centerPoint.y * 0.55 + petal.tipPoint.y * 0.45,
            };
            const screenPt = worldToScreen(ptWorld, projection);
            const isSelected = activePetal === petal.index;
            return (
              <button
                key={petal.index}
                type="button"
                onClick={() =>
                  onSelectPetal(isSelected ? null : petal.index)
                }
                aria-label={`Touch petal ${petal.index + 1}: ${cfg.firstFlower.petalMessages[petal.index]}`}
                style={{
                  left: `${screenPt.x}px`,
                  top: `${screenPt.y}px`,
                  transform: "translate(-50%, -50%)",
                }}
                className={`pointer-events-auto absolute flex h-12 w-12 items-center justify-center rounded-full transition focus-visible:outline-2 focus-visible:outline-[#402632] ${
                  isSelected
                    ? "bg-[#B98294]/18 ring-1 ring-[#B98294]/50"
                    : "hover:bg-[#B98294]/10"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full transition-all ${
                    isSelected
                      ? "scale-125 bg-[#8F5A6B]"
                      : "bg-[#B98294]/45"
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Revealed message when one of the 5 flower petals is touched */}
      {flowerInteractiveReady && activePetal !== null && (
        <div className="pointer-events-none fixed inset-x-0 top-[7vh] z-30 flex justify-center px-5 text-center sm:top-[8.5vh]">
          <div className="rounded-full border border-[#B98294]/35 bg-[#FAF6F0]/95 px-5 py-2.5 shadow-sm">
            <p
              style={{ fontSize: "clamp(1.05rem, 2vw, 1.3rem)" }}
              className="font-serif italic text-[#402632]"
            >
              {cfg.firstFlower.petalMessages[activePetal]}
            </p>
          </div>
        </div>
      )}

      {flowerCaptionOpacity > 0.01 && (
        <div
          style={{
            opacity: flowerCaptionOpacity,
            transform: reducedMotion
              ? undefined
              : `translate3d(0, ${(1 - flowerCaptionOpacity) * 12}px, 0)`,
          }}
          className="pointer-events-none fixed inset-x-0 bottom-8 z-20 flex flex-col items-center px-6 text-center sm:bottom-11"
        >
          <p
            style={{ fontSize: "clamp(1.55rem, 3.1vw, 2.2rem)" }}
            className="font-serif font-normal leading-snug text-[#402632]"
          >
            {cfg.firstFlower.completionHeadline}
          </p>
          <p
            style={{ fontSize: "clamp(0.95rem, 1.3vw, 1.08rem)" }}
            className="mt-1 font-sans text-[#6F4E5D]"
          >
            {cfg.firstFlower.completionSubline}
          </p>
          {activePetal === null && flowerInteractiveReady && (
            <span className="mt-2 font-hand text-base text-[#8F5A6B]">
              {cfg.firstFlower.tapHint}
            </span>
          )}
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* CHAPTER 4 — BOUQUET + INTERACTIVE BLOOM TOUCHES                    */}
      {/* ------------------------------------------------------------------ */}
      {bouquetInteractiveReady && (
        <div className="pointer-events-none fixed inset-0 z-20">
          {world.bouquet.blooms.map((bloom) => {
            const screenPt = worldToScreen(bloom.center, projection);
            return (
              <button
                key={bloom.id}
                type="button"
                onClick={() => onTouchBloom(bloom.id, bloom.label)}
                aria-label={`Touch ${bloom.label}`}
                style={{
                  left: `${screenPt.x}px`,
                  top: `${screenPt.y}px`,
                  transform: "translate(-50%, -50%)",
                }}
                className="pointer-events-auto absolute h-12 w-12 rounded-full transition hover:bg-[#B98294]/10 focus-visible:outline-2 focus-visible:outline-[#402632]"
              />
            );
          })}
        </div>
      )}

      {bouquetInteractiveReady && touchedBloomLabel && (
        <div className="pointer-events-none fixed inset-x-0 top-[7vh] z-20 flex justify-center px-5 text-center">
          <span className="rounded-full border border-[#A8B69A]/45 bg-[#FAF6F0]/90 px-4 py-1.5 font-hand text-lg text-[#402632] shadow-sm">
            {touchedBloomLabel}
          </span>
        </div>
      )}

      {bouquetCaptionOpacity > 0.01 && (
        <div
          style={{
            opacity: bouquetCaptionOpacity,
            transform: reducedMotion
              ? undefined
              : `translate3d(0, ${(1 - bouquetCaptionOpacity) * 10}px, 0)`,
          }}
          className="pointer-events-none fixed inset-x-0 bottom-8 z-20 flex flex-col items-center px-6 text-center sm:bottom-11"
        >
          <p
            style={{ fontSize: "clamp(1.38rem, 2.8vw, 2rem)" }}
            className="max-w-[30ch] font-serif font-normal leading-snug text-[#402632]"
          >
            {cfg.bouquet.headline}
          </p>
          <p
            style={{ fontSize: "clamp(0.95rem, 1.3vw, 1.08rem)" }}
            className="mt-1.5 font-sans text-[#6F4E5D]"
          >
            {cfg.bouquet.subline}
          </p>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* CHAPTER 6 — A LITTLE COMFORT CORNER ("HOLD FOR A HUG")             */}
      {/* ------------------------------------------------------------------ */}
      {comfortOpacity > 0.01 && (
        <div
          style={{ opacity: comfortOpacity }}
          className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-6 pb-10 pt-[7vh] text-center sm:pb-12 sm:pt-[8.5vh]"
        >
          {/* Comfort messages transition gently as user holds for a hug */}
          <div className="relative flex min-h-[82px] max-w-[34ch] flex-col items-center justify-center rounded-2xl bg-[#F3EEE6]/88 px-5 py-2">
            {hugAmount < 0.45 ? (
              <div
                style={{ opacity: 1 - Math.min(1, hugAmount * 2.2) }}
                className="space-y-1.5"
              >
                <p
                  style={{ fontSize: "clamp(1.32rem, 2.7vw, 1.92rem)" }}
                  className="font-serif leading-snug text-[#402632]"
                >
                  {cfg.comfortCorner.preHugLines[0]}
                </p>
                <p
                  style={{ fontSize: "clamp(0.95rem, 1.3vw, 1.06rem)" }}
                  className="font-sans text-[#6F4E5D]"
                >
                  {cfg.comfortCorner.preHugLines[1]}
                </p>
              </div>
            ) : (
              <div
                style={{ opacity: Math.min(1, (hugAmount - 0.35) * 2) }}
                className="space-y-1.5"
              >
                <p
                  style={{ fontSize: "clamp(1.42rem, 2.9vw, 2.08rem)" }}
                  className="font-serif italic leading-snug text-[#402632]"
                >
                  {cfg.comfortCorner.duringHugLines[0]}
                </p>
                <p
                  style={{ fontSize: "clamp(1rem, 1.4vw, 1.12rem)" }}
                  className="font-sans font-medium text-[#8F5A6B]"
                >
                  {cfg.comfortCorner.duringHugLines[1]}
                </p>
              </div>
            )}
          </div>

          {/* Interactive Hold for a Hug Button */}
          <div className="pointer-events-auto flex flex-col items-center">
            <button
              type="button"
              onPointerDown={(e) => {
                try {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                } catch {
                  // Synthetic or non-active pointers need not throw
                }
                onStartHug();
              }}
              onPointerUp={onEndHug}
              onPointerCancel={onEndHug}
              onKeyDown={(e) => {
                if ((e.key === " " || e.key === "Enter") && !isHugging) {
                  e.preventDefault();
                  onStartHug();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  onEndHug();
                }
              }}
              className={`min-h-[48px] touch-none select-none rounded-full border px-7 py-3 font-sans text-sm tracking-[0.03em] transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#402632] ${
                isHugging
                  ? "scale-105 border-[#8F5A6B] bg-[#B98294] text-[#FAF6F0] shadow-[0_12px_28px_-8px_rgba(185,130,148,0.65)]"
                  : "border-[#B98294]/50 bg-[#FAF6F0]/90 text-[#402632] shadow-sm hover:border-[#B98294] hover:bg-[#FAF6F0]"
              }`}
            >
              {isHugging
                ? cfg.comfortCorner.buttonHoldingLabel
                : cfg.comfortCorner.buttonLabel}
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* CHAPTER 7 — ONE LAST THING (TAP / DRAG ENVELOPE THREAD)          */}
      {/* ------------------------------------------------------------------ */}
      {envelopeOpacity > 0.01 && (
        <>
          <div
            style={{ opacity: envelopeOpacity }}
            className="pointer-events-none fixed inset-x-0 top-[6.5vh] z-20 flex flex-col items-center px-6 text-center sm:top-[8vh]"
          >
            <div className="rounded-2xl bg-[#F3EEE6]/90 px-5 py-2">
              <p
                style={{ fontSize: "clamp(1.55rem, 3vw, 2.15rem)" }}
                className="font-serif text-[#402632]"
              >
                {cfg.envelope.headline}
              </p>
              <p
                style={{ fontSize: "clamp(1rem, 1.35vw, 1.12rem)" }}
                className="mt-1 font-serif italic text-[#8F5A6B]"
              >
                {cfg.envelope.subline}
              </p>
            </div>
          </div>

          {/* World-projected interactive handle at the loose curly thread */}
          {(() => {
            const threadScreen = worldToScreen(
              world.envelope.pullHandleWorldPos,
              projection
            );
            return (
              <button
                type="button"
                aria-label="Pull or tap loose thread to untie letter"
                style={{
                  left: `${threadScreen.x}px`,
                  top: `${threadScreen.y}px`,
                  transform: "translate(-50%, -50%)",
                  opacity: envelopeOpacity,
                }}
                onPointerDown={(e) => {
                  try {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                  } catch {
                    // Synthetic pointers need not throw
                  }
                  dragStartY.current = e.clientY;
                  maxDraggedPx.current = 0;
                }}
                onPointerMove={(e) => {
                  if (dragStartY.current === null) return;
                  const dy = Math.max(0, Math.min(72, e.clientY - dragStartY.current));
                  maxDraggedPx.current = Math.max(maxDraggedPx.current, dy);
                  onDragThread(dy / Math.max(0.5, projection.scale));
                }}
                onPointerUp={() => {
                  if (dragStartY.current === null) return;
                  const dragged = maxDraggedPx.current;
                  dragStartY.current = null;
                  onReleaseThread(dragged < 6 || dragged >= 20);
                }}
                onPointerCancel={() => {
                  dragStartY.current = null;
                  onReleaseThread(false);
                }}
                onClick={() => {
                  if (dragStartY.current === null) onOpenLetter();
                }}
                className="fixed z-30 flex h-14 w-14 touch-none items-center justify-center rounded-full border border-dashed border-[#B98294]/65 bg-[#FAF6F0]/40 transition hover:bg-[#B98294]/15 focus-visible:outline-2 focus-visible:outline-[#402632]"
              >
                <span className="h-3 w-3 rounded-full bg-[#B98294] shadow-sm" />
              </button>
            );
          })()}

          <div
            style={{ opacity: envelopeOpacity }}
            className="pointer-events-none fixed inset-x-0 bottom-7 z-20 flex flex-col items-center gap-2 px-6 text-center sm:bottom-10"
          >
            <span className="font-hand text-base text-[#6F4E5D]">
              {cfg.envelope.pullHint}
            </span>
            <button
              type="button"
              onClick={onOpenLetter}
              className="pointer-events-auto min-h-[42px] rounded-full border border-[#B98294]/45 bg-[#FAF6F0]/95 px-6 font-sans text-xs font-medium tracking-wide text-[#402632] shadow-sm transition hover:bg-[#B98294]/15"
            >
              {cfg.envelope.accessibleOpenLabel}
            </button>
          </div>
        </>
      )}

      {/* ------------------------------------------------------------------ */}
      {/* FINAL SECRET REVEAL — COMPLETE HEART TAPESTRY                      */}
      {/* ------------------------------------------------------------------ */}
      {finaleOpacity > 0.01 && (
        <div
          style={{
            opacity: finaleOpacity,
            transform: reducedMotion
              ? undefined
              : `translate3d(0, ${(1 - finaleOpacity) * 14}px, 0)`,
          }}
          className="pointer-events-none fixed inset-x-0 bottom-6 z-20 flex flex-col items-center px-5 text-center sm:bottom-9"
        >
          <p
            style={{ fontSize: "clamp(1.55rem, 3.1vw, 2.25rem)" }}
            className="font-serif font-normal leading-snug text-[#402632]"
          >
            {cfg.finale.headline}
          </p>
          <p
            style={{ fontSize: "clamp(0.95rem, 1.35vw, 1.1rem)" }}
            className="mt-1 font-serif italic text-[#8F5A6B]"
          >
            {cfg.finale.subline}
          </p>

          <div className="pointer-events-auto mt-4 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoToComfortCorner}
              className="min-h-[42px] rounded-full border border-[#B98294]/50 bg-[#FAF6F0]/90 px-5 font-sans text-xs font-medium tracking-wide text-[#402632] shadow-sm transition hover:bg-[#B98294]/15"
            >
              {cfg.finale.comfortCornerLabel}
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="min-h-[42px] rounded-full px-4 font-sans text-xs tracking-wide text-[#6F4E5D] underline-offset-4 transition hover:text-[#402632] hover:underline"
            >
              {cfg.finale.replayLabel}
            </button>
          </div>
        </div>
      )}

      {/* Discreet accessibility shortcut straight to the final letter */}
      {progress < 0.77 && (
        <button
          type="button"
          onClick={onSkipToLetter}
          className="fixed right-5 top-4 z-30 min-h-[36px] px-2 font-sans text-[11px] tracking-[0.04em] text-[#6F4E5D]/75 underline-offset-4 transition hover:text-[#402632] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#402632] sm:right-7 sm:top-6"
        >
          {cfg.opening.skipToLetterLabel}
        </button>
      )}
    </>
  );
};
