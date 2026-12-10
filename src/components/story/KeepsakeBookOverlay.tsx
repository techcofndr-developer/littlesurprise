"use client";

import React, { useRef, useState } from "react";
import { LOVE_STORY_CONFIG } from "@/config/loveStoryConfig";

interface KeepsakeBookOverlayProps {
  /** Smooth visibility [0, 1] centered around Chapter 5 */
  opacity: number;
  /** Scroll-driven cover open fraction [0 = closed, 1 = wide open] */
  openAmount: number;
  /** Controlled current page index 0..4 */
  pageIndex: number;
  onChangePage: (index: number) => void;
  onTouchBookmark: () => void;
  reducedMotion: boolean;
}

const PageEmbroideredMotif: React.FC<{ motif: string }> = ({ motif }) => {
  if (motif === "rose") {
    return (
      <svg viewBox="0 0 80 80" className="h-14 w-14 text-[#B98294]" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="8" stroke="currentColor" strokeWidth="2.2" />
        {[0, 72, 144, 216, 288].map((deg) => (
          <path
            key={deg}
            d="M40 30 C32 16, 48 16, 40 30"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            transform={`rotate(${deg} 40 40)`}
          />
        ))}
      </svg>
    );
  }
  if (motif === "daisy") {
    return (
      <svg viewBox="0 0 80 80" className="h-14 w-14" fill="none" aria-hidden="true">
        {[0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((deg) => (
          <ellipse
            key={deg}
            cx="40"
            cy="22"
            rx="4"
            ry="10"
            stroke="#B98294"
            strokeWidth="1.6"
            transform={`rotate(${deg} 40 40)`}
          />
        ))}
        <circle cx="40" cy="40" r="6" fill="#E8D6A1" stroke="#C8AF6F" strokeWidth="1.5" />
      </svg>
    );
  }
  if (motif === "lavender") {
    return (
      <svg viewBox="0 0 80 80" className="h-14 w-14" fill="none" aria-hidden="true">
        <path d="M40 66 C40 48, 39 30, 40 16" stroke="#A8B69A" strokeWidth="2" strokeLinecap="round" />
        {[20, 28, 36, 44].map((y, idx) => (
          <g key={y}>
            <ellipse
              cx={idx % 2 === 0 ? 34 : 46}
              cy={y}
              rx="4.2"
              ry="2.6"
              fill="#C7B7D8"
              transform={`rotate(${idx % 2 === 0 ? -24 : 24} ${idx % 2 === 0 ? 34 : 46} ${y})`}
            />
            <ellipse
              cx={idx % 2 === 0 ? 45 : 35}
              cy={y + 3}
              rx="3.8"
              ry="2.4"
              fill="#C7B7D8"
              transform={`rotate(${idx % 2 === 0 ? 22 : -22} ${idx % 2 === 0 ? 45 : 35} ${y + 3})`}
            />
          </g>
        ))}
      </svg>
    );
  }
  if (motif === "heart") {
    return (
      <svg viewBox="0 0 80 80" className="h-14 w-14 text-[#B98294]" fill="none" aria-hidden="true">
        <path
          d="M40 60 C22 48, 16 34, 24 24 C30 17, 38 22, 40 28 C42 22, 50 17, 56 24 C64 34, 58 48, 40 60 Z"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeDasharray="3 2"
        />
        <path
          d="M40 50 C29 42, 26 34, 30 29 C34 25, 38 28, 40 31 C42 28, 46 25, 50 29 C54 34, 51 42, 40 50 Z"
          stroke="#C7B7D8"
          strokeWidth="1.8"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 80" className="h-14 w-14 text-[#A8B69A]" fill="none" aria-hidden="true">
      <path d="M20 52 C28 32, 34 26, 40 40 C46 54, 54 44, 60 26" stroke="#B98294" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="40" cy="40" r="3" fill="#B98294" />
      <circle cx="24" cy="42" r="2.2" fill="#A8B69A" />
      <circle cx="56" cy="34" r="2.2" fill="#E8D6A1" />
    </svg>
  );
};

export const KeepsakeBookOverlay: React.FC<KeepsakeBookOverlayProps> = ({
  opacity,
  openAmount,
  pageIndex,
  onChangePage,
  onTouchBookmark,
  reducedMotion,
}) => {
  const [bookmarkOpen, setBookmarkOpen] = useState(false);
  const [flipDirection, setFlipDirection] = useState<"next" | "prev" | null>(null);
  const pointerStartX = useRef<number | null>(null);

  if (opacity <= 0.02) return null;

  const pages = LOVE_STORY_CONFIG.book.pages;
  const activePage = pages[Math.max(0, Math.min(pages.length - 1, pageIndex))];
  const isOpenEnough = openAmount > 0.45;
  const coverAngle = -Math.min(1, Math.max(0, openAmount)) * 162;

  const goPage = (dir: "next" | "prev") => {
    const nextIdx =
      dir === "next"
        ? Math.min(pages.length - 1, pageIndex + 1)
        : Math.max(0, pageIndex - 1);
    if (nextIdx === pageIndex) return;
    setFlipDirection(dir);
    onChangePage(nextIdx);
    window.setTimeout(() => setFlipDirection(null), 260);
  };

  return (
    <div
      style={{ opacity }}
      aria-hidden={opacity < 0.15}
      className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center px-4 pb-8 pt-6"
    >
      {/* Top whisper label */}
      <p
        style={{ opacity: isOpenEnough ? 1 : 0.4 }}
        className="mb-3 font-sans text-[11px] uppercase tracking-[0.24em] text-[#6F4E5D] transition-opacity duration-300"
      >
        {LOVE_STORY_CONFIG.book.coverTitle}
      </p>

      {/* Book Stage with CSS 3D Perspective */}
      <div
        className="pointer-events-auto relative w-full max-w-[340px] sm:max-w-[630px]"
        style={{ perspective: "1400px" }}
        onPointerDown={(e) => {
          pointerStartX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (pointerStartX.current === null || !isOpenEnough) return;
          const dx = e.clientX - pointerStartX.current;
          pointerStartX.current = null;
          if (dx <= -36) goPage("next");
          else if (dx >= 36) goPage("prev");
        }}
      >
        <div className="relative flex min-h-[250px] w-full items-stretch rounded-xl border border-[#B98294]/35 bg-[#FAF6F0] shadow-[0_22px_50px_-16px_rgba(64,38,50,0.2)] sm:min-h-[300px]">
          {/* Interactive Crochet Flower Bookmark attached to top spine */}
          <button
            type="button"
            onClick={() => {
              setBookmarkOpen((v) => !v);
              onTouchBookmark();
            }}
            aria-label="Touch crochet flower bookmark"
            className="group absolute -top-7 right-6 z-30 flex flex-col items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B98294] sm:left-1/2 sm:right-auto sm:-translate-x-1/2"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F8F3EC] shadow-sm ring-1 ring-[#B98294]/30 transition-transform duration-300 group-hover:-translate-y-1 group-active:scale-95">
              {/* Detailed 5-petal rose bookmark SVG */}
              <svg viewBox="0 0 36 36" className="h-7 w-7" fill="none" aria-hidden="true">
                {[0, 72, 144, 216, 288].map((deg) => (
                  <circle
                    key={deg}
                    cx="18"
                    cy="10"
                    r="4.5"
                    fill="#D7ACB9"
                    stroke="#B98294"
                    strokeWidth="1.2"
                    transform={`rotate(${deg} 18 18)`}
                  />
                ))}
                <circle cx="18" cy="18" r="4" fill="#B98294" />
              </svg>
            </span>
            <span className="h-6 w-[2.5px] rounded-b bg-[#A8B69A] transition-all duration-300 group-hover:h-7" />
          </button>

          {bookmarkOpen && (
            <div className="absolute -top-14 right-2 z-40 rounded-full border border-[#B98294]/30 bg-[#FAF6F0]/95 px-3 py-1 shadow-sm sm:left-1/2 sm:right-auto sm:-translate-x-1/2">
              <span className="whitespace-nowrap font-hand text-base text-[#402632]">
                {LOVE_STORY_CONFIG.book.bookmarkNote}
              </span>
            </div>
          )}

          {/* Left Desktop Page / Visual Motif Spread */}
          <div className="hidden flex-1 flex-col items-center justify-between border-r border-[#B98294]/25 bg-gradient-to-l from-[#F1E9DD]/65 to-[#FAF6F0] p-7 text-center sm:flex">
            <span className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#8F5A6B]/80">
              Page {activePage.id} of {pages.length}
            </span>
            <div className="flex flex-col items-center gap-3">
              <PageEmbroideredMotif motif={activePage.motif} />
              <span className="font-hand text-lg text-[#6F4E5D]">
                stitched by hand
              </span>
            </div>
            <div className="h-px w-14 bg-[#B98294]/30" />
          </div>

          {/* Primary Active Reading Page (Full width on mobile, right spread on desktop) */}
          <div
            className="relative flex flex-1 flex-col items-center justify-between px-6 py-7 text-center transition-transform duration-300 sm:px-8 sm:py-8"
            style={{
              transform:
                !reducedMotion && flipDirection
                  ? `rotateY(${flipDirection === "next" ? -7 : 7}deg)`
                  : undefined,
            }}
          >
            {/* Mobile motif & folio */}
            <div className="flex w-full items-center justify-between sm:hidden">
              <span className="font-sans text-[10px] uppercase tracking-[0.2em] text-[#8F5A6B]/80">
                Page {activePage.id} / {pages.length}
              </span>
              <PageEmbroideredMotif motif={activePage.motif} />
            </div>

            <div className="my-auto flex flex-col items-center py-3">
              <p
                style={{ fontSize: "clamp(1.28rem, 2.35vw, 1.62rem)" }}
                className="max-w-[26ch] font-serif font-normal leading-[1.42] text-[#402632]"
              >
                &ldquo;{activePage.text}&rdquo;
              </p>
            </div>

            {/* Interactive page navigation bar */}
            <div className="mt-2 flex w-full items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => goPage("prev")}
                disabled={pageIndex === 0}
                className="min-h-[38px] rounded-full px-3 font-sans text-xs tracking-wide text-[#6F4E5D] transition hover:bg-[#B98294]/12 hover:text-[#402632] disabled:opacity-30"
              >
                &larr; Prev
              </button>

              <div className="flex items-center gap-1.5" aria-label="Book pages">
                {pages.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Go to page ${p.id}`}
                    onClick={() => onChangePage(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === pageIndex
                        ? "w-5 bg-[#B98294]"
                        : "w-2 bg-[#B98294]/30 hover:bg-[#B98294]/55"
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => goPage("next")}
                disabled={pageIndex === pages.length - 1}
                className="min-h-[38px] rounded-full px-3 font-sans text-xs tracking-wide text-[#6F4E5D] transition hover:bg-[#B98294]/12 hover:text-[#402632] disabled:opacity-30"
              >
                Next &rarr;
              </button>
            </div>
          </div>

          {/* Hinged Stitched Front Cover (smoothly folds open along left spine via scroll!) */}
          <div
            aria-hidden="true"
            style={{
              transformOrigin: "left center",
              transform: `rotateY(${coverAngle}deg)`,
              backfaceVisibility: "hidden",
              opacity: coverAngle < -110 ? 0 : 1,
              pointerEvents: coverAngle < -60 ? "none" : "auto",
            }}
            className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#B98294]/55 bg-[#F5EFE6] p-8 text-center shadow-md transition-opacity duration-200"
          >
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-[#B98294]/35 text-[#B98294]">
              <span className="h-2.5 w-2.5 rounded-full bg-[#B98294]" />
            </div>
            <p className="font-serif text-2xl italic text-[#402632]">
              {LOVE_STORY_CONFIG.book.coverTitle}
            </p>
            <p className="mt-1 font-hand text-base text-[#6F4E5D]">
              {LOVE_STORY_CONFIG.book.coverSubtitle}
            </p>
          </div>
        </div>
      </div>

      {/* Swipe / Tap instruction */}
      <p className="mt-3 font-sans text-xs tracking-[0.04em] text-[#6F4E5D]">
        {LOVE_STORY_CONFIG.book.scrollHint}
      </p>
    </div>
  );
};
