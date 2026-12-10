"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, X } from "lucide-react";
import { LETTER_PARAGRAPHS, PersonalizationConfig } from "@/lib/experienceConfig";
import { comfortAudio } from "@/lib/audioEngine";

interface LetterOverlayProps {
  open: boolean;
  config: PersonalizationConfig;
  onClose: () => void;
  onOpenPersonalize: () => void;
}

export const LetterOverlay: React.FC<LetterOverlayProps> = ({
  open,
  config,
  onClose,
  onOpenPersonalize,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);

  useEffect(() => {
    if (!open && isPlayingVoice) {
      audioRef.current?.pause();
      setIsPlayingVoice(false);
      comfortAudio.setDucking(false);
    }
  }, [open, isPlayingVoice]);

  if (!open) return null;

  const toggleVoiceNote = () => {
    if (!config.voiceNoteUrl || !audioRef.current) return;
    if (isPlayingVoice) {
      audioRef.current.pause();
      setIsPlayingVoice(false);
      comfortAudio.setDucking(false);
    } else {
      void audioRef.current.play();
      setIsPlayingVoice(true);
      comfortAudio.setDucking(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#52323E]/25 p-4 backdrop-blur-sm transition-opacity"
      role="dialog"
      aria-modal="true"
      aria-label="A letter inside the stitches"
    >
      <div className="relative max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border-2 border-dashed border-[#D89AA8] bg-[#FFF5E8] p-7 shadow-2xl sm:p-10">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fold letter back into pocket"
          className="absolute right-4 top-4 rounded-full p-2 text-[#844C60]/70 transition hover:bg-[#F5DCE4]/70 hover:text-[#52323E]"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Embroidered tiny heart crest */}
        <div className="mb-5 flex justify-center">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F5DCE4] text-lg text-[#844C60]">
            ♥
          </span>
        </div>

        <div className="space-y-4 font-serif text-[16px] leading-relaxed text-[#52323E] sm:text-[17px]">
          {LETTER_PARAGRAPHS.map((para, idx) => (
            <p
              key={idx}
              className={
                idx === 0
                  ? "font-hand text-3xl text-[#844C60]"
                  : idx >= 5 && idx <= 7
                  ? "pl-3 italic text-[#6D4152]"
                  : ""
              }
            >
              {para}
            </p>
          ))}
        </div>

        <p className="mt-7 font-hand text-3xl text-[#844C60]">
          — {config.senderName}
        </p>

        {/* Optional Voice Recording Player */}
        <div className="mt-7 rounded-xl border border-[#D89AA8]/40 bg-[#F7EBDD]/80 p-4">
          {config.voiceNoteUrl ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleVoiceNote}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#D89AA8] text-[#FFF5E8] transition hover:bg-[#844C60]"
                >
                  {isPlayingVoice ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-0.5" />}
                </button>
                <div>
                  <p className="font-serif text-sm font-medium text-[#52323E]">
                    A voice note for you
                  </p>
                  <p className="font-serif text-xs text-[#844C60]/75">
                    Play whenever you want to hear me
                  </p>
                </div>
              </div>
              <Volume2 className="h-4 w-4 text-[#844C60]/60" />
              <audio
                ref={audioRef}
                src={config.voiceNoteUrl}
                onEnded={() => {
                  setIsPlayingVoice(false);
                  comfortAudio.setDucking(false);
                }}
              />
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-serif text-xs text-[#844C60]/80">
                Want to attach a personal voice recording to this letter?
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPersonalize();
                }}
                className="rounded-full border border-[#D89AA8] px-3.5 py-1 font-serif text-xs text-[#844C60] transition hover:bg-[#F5DCE4]"
              >
                Add voice note
              </button>
            </div>
          )}
        </div>

        <p className="mt-8 border-t border-[#D89AA8]/30 pt-5 text-center font-serif text-xs tracking-wide text-[#844C60]/80">
          Made with code. Crocheted with love. Created only for you.
        </p>
      </div>
    </div>
  );
};
