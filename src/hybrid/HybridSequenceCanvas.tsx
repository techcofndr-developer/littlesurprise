"use client";

import React, { useEffect, useRef, useState } from "react";
import { HybridStageAsset } from "./assetRegistry";

interface HybridSequenceCanvasProps {
  asset: HybridStageAsset;
  /** Normalized progress within this asset stage (0..1) */
  progress: number;
  /** Edge feather style: radial for 1:1 studio hero, wide-ellipse for 16:9 macro sequences */
  featherMode?: "radial" | "wide-ellipse" | "none";
  /** Optional subtle photographic parallax multiplier */
  parallaxAmount?: number;
  /** Optional focal zoom (1.0 = default contain) */
  zoom?: number;
  /** Optional focal pan X in normalized units */
  panX?: number;
  /** Optional focal pan Y in normalized units */
  panY?: number;
  /** Called when primary asset/sequence availability is confirmed */
  onAvailabilityChange?: (available: boolean) => void;
  className?: string;
}

export function formatSequenceUrl(pattern: string, index: number): string {
  const padded = String(index).padStart(4, "0");
  return pattern.replace("{index}", padded);
}

/**
 * High-DPI Canvas frame & studio-hero renderer for the hybrid cinematic pipeline.
 * - Preloads sequence frames in prioritized stride passes + controlled concurrency.
 * - Uses fractional dual-frame blending (floor/ceil) for ultra-smooth scrub transitions.
 * - Retains the last valid decoded frame so fast scrolling never flickers or blanks.
 */
export const HybridSequenceCanvas: React.FC<HybridSequenceCanvasProps> = ({
  asset,
  progress,
  featherMode = "radial",
  parallaxAmount = 0,
  zoom = 1,
  panX = 0,
  panY = 0,
  onAvailabilityChange,
  className = "",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameCacheRef = useRef<Map<number, HTMLImageElement>>(new Map());
  const stillImgRef = useRef<HTMLImageElement | null>(null);
  const lastDrawnImgRef = useRef<HTMLImageElement | null>(null);

  const [loadState, setLoadState] = useState<"loading" | "ready" | "missing">("loading");
  const [cacheVersion, setCacheVersion] = useState(0);

  // Load still hero or prioritized sequence preload
  useEffect(() => {
    frameCacheRef.current.clear();
    stillImgRef.current = null;
    lastDrawnImgRef.current = null;

    let cancelled = false;

    if (asset.kind === "still-hero" && asset.stillSrc) {
      setLoadState("loading");
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (cancelled) return;
        stillImgRef.current = img;
        setLoadState("ready");
        onAvailabilityChange?.(true);
      };
      img.onerror = () => {
        if (cancelled) return;
        setLoadState("missing");
        onAvailabilityChange?.(false);
      };
      img.src = asset.stillSrc;
      return () => {
        cancelled = true;
      };
    }

    if (asset.kind === "image-sequence" && asset.sequencePattern && asset.frameCount) {
      setLoadState("loading");
      const total = asset.frameCount;
      const pattern = asset.sequencePattern;

      // Build priority order: frame 1 first, then stride-4 keyframes, then all remaining frames
      const queue: number[] = [1];
      for (let i = 2; i <= total; i += 4) queue.push(i);
      for (let i = 2; i <= total; i++) {
        if ((i - 2) % 4 !== 0) queue.push(i);
      }

      const probe = new Image();
      probe.decoding = "async";
      probe.onload = () => {
        if (cancelled) return;
        frameCacheRef.current.set(1, probe);
        setLoadState("ready");
        onAvailabilityChange?.(true);

        // Concurrent worker pool (6 workers) to load all 135 WebP frames cleanly
        let cursor = 1;
        const loadNext = () => {
          if (cancelled || cursor >= queue.length) return;
          const frameIdx = queue[cursor++];
          const img = new Image();
          img.decoding = "async";
          img.onload = () => {
            if (cancelled) return;
            frameCacheRef.current.set(frameIdx, img);
            // Trigger redraw periodically as early batches complete
            if (frameCacheRef.current.size % 12 === 0 || frameCacheRef.current.size === total) {
              setCacheVersion((v) => v + 1);
            }
            loadNext();
          };
          img.onerror = () => {
            loadNext();
          };
          img.src = formatSequenceUrl(pattern, frameIdx);
        };

        for (let w = 0; w < 6; w++) loadNext();
      };
      probe.onerror = () => {
        if (cancelled) return;
        setLoadState("missing");
        onAvailabilityChange?.(false);
      };
      probe.src = formatSequenceUrl(pattern, 1);

      return () => {
        cancelled = true;
      };
    }

    setLoadState("missing");
    onAvailabilityChange?.(false);
  }, [asset, onAvailabilityChange]);

  // Draw active frame(s) onto high-DPI canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || loadState !== "ready") return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, rect.width, rect.height);

      let imgA: HTMLImageElement | null = stillImgRef.current;
      let imgB: HTMLImageElement | null = null;
      let blend = 0;

      if (asset.kind === "image-sequence" && asset.frameCount) {
        const clampedP = Math.max(0, Math.min(1, progress));
        const frameFloat = clampedP * (asset.frameCount - 1);
        const idx0 = Math.floor(frameFloat) + 1;
        const idx1 = Math.min(asset.frameCount, idx0 + 1);
        blend = frameFloat - Math.floor(frameFloat);

        const cachedA = frameCacheRef.current.get(idx0);
        const cachedB = frameCacheRef.current.get(idx1);

        if (cachedA) {
          imgA = cachedA;
          imgB = cachedB ?? null;
        } else {
          // Nearest available frame fallback so rapid jumps never blank out
          let best: HTMLImageElement | null = lastDrawnImgRef.current;
          let bestDist = Infinity;
          frameCacheRef.current.forEach((img, k) => {
            const d = Math.abs(k - idx0);
            if (d < bestDist) {
              bestDist = d;
              best = img;
            }
          });
          imgA = best;
        }
      }

      if (imgA && imgA.naturalWidth > 0) {
        lastDrawnImgRef.current = imgA;

        const pad = rect.width < 640 ? 2 : 6;
        const availW = rect.width - pad * 2;
        const availH = rect.height - pad * 2;
        const imgRatio = imgA.naturalWidth / imgA.naturalHeight;
        const boxRatio = availW / availH;

        let drawW = availW;
        let drawH = availH;
        if (imgRatio > boxRatio) {
          drawH = availW / imgRatio;
        } else {
          drawW = availH * imgRatio;
        }

        const scaledW = drawW * zoom;
        const scaledH = drawH * zoom;
        const dx = (rect.width - scaledW) / 2 + panX * scaledW;
        const dy = (rect.height - scaledH) / 2 - parallaxAmount * 14 + panY * scaledH;

        ctx.globalAlpha = 1;
        ctx.drawImage(imgA, dx, dy, scaledW, scaledH);

        // Smooth fractional frame cross-blend to eliminate 24fps step jumps
        if (imgB && imgB.naturalWidth > 0 && blend > 0.02) {
          ctx.globalAlpha = blend;
          ctx.drawImage(imgB, dx, dy, scaledW, scaledH);
          ctx.globalAlpha = 1;
        }

        if (featherMode === "radial") {
          const cx = dx + scaledW * 0.5;
          const cy = dy + scaledH * 0.5;
          const maxR = Math.min(scaledW, scaledH) * 0.495;
          const grad = ctx.createRadialGradient(cx, cy, maxR * 0.72, cx, cy, maxR);
          grad.addColorStop(0, "rgba(0,0,0,1)");
          grad.addColorStop(0.55, "rgba(0,0,0,0.88)");
          grad.addColorStop(0.85, "rgba(0,0,0,0.35)");
          grad.addColorStop(1, "rgba(0,0,0,0)");

          ctx.globalCompositeOperation = "destination-in";
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, rect.width, rect.height);
          ctx.globalCompositeOperation = "source-over";
        } else if (featherMode === "wide-ellipse") {
          // Softly feather edges of 16:9 macro frame into #ECE8DF linen without hiding top yarn ball
          const cx = rect.width * 0.5;
          const cy = rect.height * 0.5;
          const rx = Math.min(rect.width, scaledW) * 0.5;
          const ry = Math.min(rect.height, scaledH) * 0.5;

          ctx.save();
          ctx.globalCompositeOperation = "destination-in";
          ctx.translate(cx, cy);
          ctx.scale(rx, ry);
          const grad = ctx.createRadialGradient(0, 0, 0.64, 0, 0, 0.97);
          grad.addColorStop(0, "rgba(0,0,0,1)");
          grad.addColorStop(0.55, "rgba(0,0,0,0.9)");
          grad.addColorStop(0.84, "rgba(0,0,0,0.36)");
          grad.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, 1.05, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      ctx.restore();
    };

    const rafId = requestAnimationFrame(render);
    window.addEventListener("resize", render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", render);
    };
  }, [asset, loadState, progress, cacheVersion, featherMode, parallaxAmount, zoom, panX, panY]);

  if (loadState === "missing") {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9A0AE]/60 bg-[#EFEAE0]/95 p-6 text-center ${className}`}
      >
        <p className="font-sans text-[11px] font-medium uppercase tracking-[0.22em] text-[#7A4D5F]">
          Asset Missing
        </p>
        <p className="mt-2 font-serif text-xl text-[#361B28]">{asset.title}</p>
      </div>
    );
  }

  return (
    <div className={`relative h-full w-full ${className}`}>
      <canvas
        ref={canvasRef}
        aria-label={asset.title}
        className="block h-full w-full"
      />
    </div>
  );
};
