"use client";

import React, { useRef, useState } from "react";
import { Mic, Square, Upload, X } from "lucide-react";
import {
  DEFAULT_PERSONALIZATION,
  HairstyleOption,
  PALETTE,
  PersonalizationConfig,
} from "@/lib/experienceConfig";

interface PersonalizeModalProps {
  open: boolean;
  config: PersonalizationConfig;
  onChange: (next: PersonalizationConfig) => void;
  onClose: () => void;
}

const HAIRSTYLES: { id: HairstyleOption; label: string }[] = [
  { id: "long-wavy", label: "Long Wavy" },
  { id: "bob", label: "Soft Bob" },
  { id: "ponytail", label: "Ponytail" },
  { id: "short-curly", label: "Short Curly" },
  { id: "neat-part", label: "Side Part" },
];

const YARN_COLORS = [
  { hex: PALETTE.dustyRose, name: "Dusty Rose" },
  { hex: PALETTE.strawberryMilk, name: "Strawberry Milk" },
  { hex: PALETTE.softLavender, name: "Soft Lavender" },
  { hex: PALETTE.sageGreen, name: "Sage Green" },
  { hex: PALETTE.warmBerry, name: "Warm Berry" },
  { hex: PALETTE.vanillaCream, name: "Vanilla Cream" },
];

const HAIR_COLORS = [
  "#2F2322",
  "#4A3634",
  "#73503C",
  "#B68A58",
  "#A95B48",
];

export const PersonalizeModal: React.FC<PersonalizeModalProps> = ({
  open,
  config,
  onChange,
  onClose,
}) => {
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  if (!open) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange({ ...config, bookPhotoUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVoiceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange({ ...config, voiceNoteUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            onChange({ ...config, voiceNoteUrl: reader.result });
          }
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((tr) => tr.stop());
      };
      recorderRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      // Microphone access declined or unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#52323E]/30 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Personalize your handmade gift"
    >
      <div className="relative max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#D89AA8]/50 bg-[#FFF5E8] p-6 text-[#52323E] shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close personalization"
          className="absolute right-4 top-4 rounded-full p-2 text-[#844C60]/70 hover:bg-[#F5DCE4]"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="font-hand text-3xl text-[#844C60]">Personalize Your Gift</h2>
        <p className="mt-1 font-serif text-xs text-[#844C60]/80">
          Customize your amigurumi characters, hidden initials, keepsake photo, and voice note.
        </p>

        <div className="mt-5 space-y-5 font-serif text-sm">
          {/* Names & Initial */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block sm:col-span-2">
              <span className="text-xs text-[#844C60]">Your signature name / nickname</span>
              <input
                type="text"
                value={config.senderName}
                onChange={(e) => onChange({ ...config, senderName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[#D89AA8]/50 bg-white/70 px-3 py-1.5 text-sm outline-none focus:border-[#844C60]"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#844C60]">Her initial</span>
              <input
                type="text"
                maxLength={2}
                value={config.girlfriendInitial}
                onChange={(e) =>
                  onChange({ ...config, girlfriendInitial: e.target.value.toUpperCase() })
                }
                className="mt-1 w-full rounded-lg border border-[#D89AA8]/50 bg-white/70 px-3 py-1.5 text-center text-sm outline-none focus:border-[#844C60]"
              />
            </label>
          </div>

          {/* Her Amigurumi */}
          <div className="rounded-xl border border-[#D89AA8]/30 bg-[#F7EBDD]/60 p-4">
            <p className="font-medium text-[#844C60]">Her Crochet Character</p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-[#844C60]/80">Hairstyle</span>
                <select
                  value={config.girlfriendHairstyle}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      girlfriendHairstyle: e.target.value as HairstyleOption,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D89AA8]/40 bg-white/80 px-2 py-1.5 text-xs"
                >
                  {HAIRSTYLES.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.label}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <span className="text-xs text-[#844C60]/80">Hair Shade</span>
                <div className="mt-1.5 flex gap-1.5">
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onChange({ ...config, girlfriendHairColor: c })}
                      style={{ backgroundColor: c }}
                      className={`h-6 w-6 rounded-full border-2 ${
                        config.girlfriendHairColor === c
                          ? "border-[#844C60] scale-110"
                          : "border-transparent"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-3">
              <span className="text-xs text-[#844C60]/80">Sweater Yarn Colour</span>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {YARN_COLORS.map((yc) => (
                  <button
                    key={yc.hex}
                    type="button"
                    title={yc.name}
                    onClick={() => onChange({ ...config, girlfriendOutfitColor: yc.hex })}
                    style={{ backgroundColor: yc.hex }}
                    className={`h-6 w-6 rounded-full border-2 ${
                      config.girlfriendOutfitColor === yc.hex
                        ? "border-[#52323E] scale-110"
                        : "border-[#D89AA8]/30"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Your Amigurumi */}
          <div className="rounded-xl border border-[#D89AA8]/30 bg-[#F7EBDD]/60 p-4">
            <p className="font-medium text-[#844C60]">Your Crochet Character</p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs text-[#844C60]/80">Hairstyle</span>
                <select
                  value={config.senderHairstyle}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      senderHairstyle: e.target.value as HairstyleOption,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[#D89AA8]/40 bg-white/80 px-2 py-1.5 text-xs"
                >
                  {HAIRSTYLES.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.label}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <span className="text-xs text-[#844C60]/80">Hair Shade</span>
                <div className="mt-1.5 flex gap-1.5">
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onChange({ ...config, senderHairColor: c })}
                      style={{ backgroundColor: c }}
                      className={`h-6 w-6 rounded-full border-2 ${
                        config.senderHairColor === c
                          ? "border-[#844C60] scale-110"
                          : "border-transparent"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-3">
              <span className="text-xs text-[#844C60]/80">Sweater Yarn Colour</span>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {YARN_COLORS.map((yc) => (
                  <button
                    key={yc.hex}
                    type="button"
                    title={yc.name}
                    onClick={() => onChange({ ...config, senderOutfitColor: yc.hex })}
                    style={{ backgroundColor: yc.hex }}
                    className={`h-6 w-6 rounded-full border-2 ${
                      config.senderOutfitColor === yc.hex
                        ? "border-[#52323E] scale-110"
                        : "border-[#D89AA8]/30"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Optional Photo + Voice Recording */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#D89AA8] bg-white/60 px-3 py-3 text-xs text-[#844C60] hover:bg-[#F5DCE4]/50">
              <Upload className="h-4 w-4" />
              <span>{config.bookPhotoUrl ? "Photo attached ✓" : "Book photo (optional)"}</span>
              <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
            </label>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={toggleRecording}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-3 text-xs transition ${
                  recording
                    ? "border-[#844C60] bg-[#844C60] text-white"
                    : "border-dashed border-[#D89AA8] bg-white/60 text-[#844C60] hover:bg-[#F5DCE4]/50"
                }`}
              >
                {recording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                <span>{recording ? "Stop" : config.voiceNoteUrl ? "Re-record" : "Record voice"}</span>
              </button>
              <label className="flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-[#D89AA8] bg-white/60 px-3 py-3 text-xs text-[#844C60] hover:bg-[#F5DCE4]/50">
                <Upload className="h-3.5 w-3.5" />
                <input type="file" accept="audio/*" className="hidden" onChange={handleVoiceUpload} />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => onChange(DEFAULT_PERSONALIZATION)}
              className="text-xs text-[#844C60]/70 underline hover:text-[#52323E]"
            >
              Reset defaults
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-[#844C60] px-5 py-2 text-xs font-medium text-[#FFF5E8] transition hover:bg-[#6E3D4F]"
            >
              Save &amp; Return
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
