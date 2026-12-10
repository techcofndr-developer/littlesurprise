"use client";

import React, { useEffect, useRef } from "react";
import { LOVE_STORY_CONFIG } from "@/config/loveStoryConfig";

interface PersonalLetterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onContinueToFinale: () => void;
}

export const PersonalLetterModal: React.FC<PersonalLetterModalProps> = ({
  isOpen,
  onClose,
  onContinueToFinale,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const { letterParagraphs, voiceNoteUrl, voiceNoteLabel } = LOVE_STORY_CONFIG.envelope;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personal letter"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#402632]/30 px-4 py-6 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[84dvh] w-full max-w-[540px] flex-col rounded-xl border border-[#B98294]/40 bg-[#FAF6F0] shadow-[0_28px_60px_-16px_rgba(64,38,50,0.28)]">
        {/* Top delicate stitched border accent */}
        <div className="flex items-center justify-between border-b border-[#B98294]/20 px-6 py-4 sm:px-8">
          <span className="font-sans text-[11px] uppercase tracking-[0.22em] text-[#8F5A6B]">
            For you, always
          </span>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close letter"
            className="min-h-[36px] min-w-[36px] rounded-full font-sans text-xs text-[#6F4E5D] transition hover:bg-[#B98294]/12 hover:text-[#402632]"
          >
            Close &times;
          </button>
        </div>

        {/* Scrollable letter stationery */}
        <div className="overflow-y-auto px-6 py-6 sm:px-9 sm:py-8">
          <div className="space-y-4 font-serif text-[#402632]">
            {letterParagraphs.map((paragraph, idx) => {
              const isSalutation = idx === 0;
              const isSignOff = idx === letterParagraphs.length - 1;
              if (isSalutation) {
                return (
                  <p
                    key={idx}
                    style={{ fontSize: "clamp(1.35rem, 2.4vw, 1.6rem)" }}
                    className="font-serif italic text-[#402632]"
                  >
                    {paragraph}
                  </p>
                );
              }
              if (isSignOff) {
                return (
                  <p
                    key={idx}
                    className="pt-2 font-hand text-2xl text-[#8F5A6B]"
                  >
                    {paragraph}
                  </p>
                );
              }
              return (
                <p
                  key={idx}
                  style={{ fontSize: "clamp(1.06rem, 1.8vw, 1.2rem)" }}
                  className="leading-[1.68] text-[#402632]/95"
                >
                  {paragraph}
                </p>
              );
            })}
          </div>

          {voiceNoteUrl && (
            <div className="mt-6 rounded-lg border border-[#B98294]/30 bg-[#F3EEE6] p-4">
              <p className="mb-2 font-sans text-xs tracking-wide text-[#6F4E5D]">
                {voiceNoteLabel}
              </p>
              <audio controls preload="none" src={voiceNoteUrl} className="w-full" />
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#B98294]/20 bg-[#F5EFE6]/70 px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-full px-4 font-sans text-xs tracking-wide text-[#6F4E5D] transition hover:bg-[#B98294]/10 hover:text-[#402632]"
          >
            Fold envelope
          </button>
          <button
            type="button"
            onClick={onContinueToFinale}
            className="min-h-[42px] rounded-full bg-[#B98294] px-5 font-sans text-xs font-medium tracking-wide text-[#FAF6F0] transition hover:bg-[#9D697A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#402632]"
          >
            One final look &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};
