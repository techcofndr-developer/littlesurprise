"use client";

import React, { useEffect, useId, useRef, useState } from "react";

interface ScrollYarnStrandProps {
  /** Normalized progress of strand extension (0 = hidden below viewport, 1 = full resting curve matching frame_0001) */
  drawProgress: number;
  /** Opacity for smooth dissolve into frame_0001.webp */
  opacity: number;
}

/**
 * Tactile scroll-driven SVG dusty-pink yarn strand.
 * Emerges from well below the bottom of both desktop and mobile viewports (y=2100),
 * extends along a soft S-curve aligned to frame_0001.webp, and renders diagonal
 * 2-ply wool pattern + micro-fibre edge fuzz + velvety contact shadow.
 */
export const ScrollYarnStrand: React.FC<ScrollYarnStrandProps> = ({
  drawProgress,
  opacity,
}) => {
  const uid = useId().replace(/:/g, "");
  const pathRef = useRef<SVGPathElement | null>(null);
  const [pathLength, setPathLength] = useState(2600);

  // Starts far below viewport (y=2100) so on tall mobile screens it still rises cleanly from offscreen bottom
  const strandPath =
    "M 110 2100 L 110 860 C 110 730, 108 655, 165 612 C 235 558, 345 532, 435 544 C 505 554, 535 596, 610 584 C 685 572, 725 482, 788 470 C 836 462, 862 504, 842 536 C 830 554, 816 554, 804 544";

  useEffect(() => {
    if (pathRef.current) {
      setPathLength(pathRef.current.getTotalLength());
    }
  }, []);

  const clamped = Math.max(0, Math.min(1, drawProgress));
  const dashOffset = pathLength * (1 - clamped);

  if (opacity <= 0.005 || clamped <= 0.002) return null;

  return (
    <svg
      viewBox="0 0 1280 720"
      className="pointer-events-none h-full w-full overflow-visible"
      style={{ opacity }}
      aria-hidden="true"
    >
      <defs>
        {/* Diagonal spun wool ply pattern (38 deg twist, soft organic shading) */}
        <pattern
          id={`wool-ply-${uid}`}
          width="14"
          height="14"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(38)"
        >
          <rect width="14" height="14" fill="#CE929E" />
          <path d="M 0 3 L 14 3" stroke="#E3B3BD" strokeWidth="3.5" opacity="0.7" />
          <path d="M 0 10 L 14 10" stroke="#A66A77" strokeWidth="2.8" opacity="0.55" />
          <path d="M 0 13 L 14 13" stroke="#B97B88" strokeWidth="1.5" opacity="0.4" />
        </pattern>

        {/* Subtle wool fibre fuzz & micro-softness */}
        <filter id={`yarn-fuzz-${uid}`} x="-12%" y="-12%" width="124%" height="124%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.55"
            numOctaves="3"
            seed="11"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="2.1"
            xChannelSelector="R"
            yChannelSelector="G"
            result="fuzzed"
          />
          <feGaussianBlur in="fuzzed" stdDeviation="0.4" />
        </filter>

        {/* Soft lower-left contact shadow matching upper-right morning window light */}
        <filter id={`yarn-shadow-${uid}`} x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="5.5" />
        </filter>
      </defs>

      {/* Soft velvety contact shadow */}
      <path
        d={strandPath}
        fill="none"
        stroke="#6B564A"
        strokeWidth="15"
        strokeLinecap="round"
        opacity="0.22"
        transform="translate(-4, 7)"
        filter={`url(#yarn-shadow-${uid})`}
        strokeDasharray={pathLength}
        strokeDashoffset={dashOffset}
      />

      {/* Spun diagonal-ply wool yarn body with fuzzy edges */}
      <path
        ref={pathRef}
        d={strandPath}
        fill="none"
        stroke={`url(#wool-ply-${uid})`}
        strokeWidth="15"
        strokeLinecap="round"
        filter={`url(#yarn-fuzz-${uid})`}
        strokeDasharray={pathLength}
        strokeDashoffset={dashOffset}
      />

      {/* Soft upper sunlit wool sheen ridge */}
      <path
        d={strandPath}
        fill="none"
        stroke="#E9C0C8"
        strokeWidth="4.5"
        strokeLinecap="round"
        opacity="0.5"
        transform="translate(1.2, -2.2)"
        filter={`url(#yarn-fuzz-${uid})`}
        strokeDasharray={pathLength}
        strokeDashoffset={dashOffset}
      />
    </svg>
  );
};
