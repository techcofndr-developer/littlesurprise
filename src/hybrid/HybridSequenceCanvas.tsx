"use client";

import React, { useEffect, useRef, useState } from "react";
import { HybridStageAsset } from "./assetRegistry";

interface HybridSequenceCanvasProps {
  asset: HybridStageAsset;
  /** Normalized progress within the active stage (0..1) */
  progress: number;
  /** Softly feathers image edges inside the canvas so subjects blend into the linen backdrop */
  featherEdges?: boolean;
  className?: string;
}

function formatSequenceUrl(pattern: string, index: number): string {
  const padded = String(index).padStart(4, "0");
  return pattern.replace("{index}", padded);
}

/**
 * Canvas-based frame & studio-hero renderer for the hybrid cinematic pipeline.
 * Handles high-DPI scaling, contain-safe framing (zero cropped subjects),
 * edge feathering directly in image-space, and explicit missing-asset identification.
 */
export const HybridSequenceCanvas: React.FC<HybridSequenceCanvasProps> = ({
  asset,
  progress,
  featherEdges = true,
  className = "",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameCacheRef = useRef<Map<number, HTMLImageElement>>(new Map());
  const stillImgRef = useRef<HTMLImageElement | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "missing">(
    asset.status === "pending-asset" ? "missing" : "loading"
  );

  useEffect(() => {
    frameCacheRef.current.clear();
    stillImgRef.current = null;

    if (asset.status === "pending-asset") {
      setLoadState("missing");
      return;
    }

    if (asset.kind === "still-hero" && asset.stillSrc) {
      setLoadState("loading");
      const img = new Image();
      img.onload = () => {
        stillImgRef.current = img;
        setLoadState("ready");
      };
      img.onerror = () => {
        setLoadState("missing");
      };
      img.src = asset.stillSrc;
      return;
    }

    if (asset.kind === "image-sequence" && asset.sequencePattern && asset.frameCount) {
      setLoadState("loading");
      const preloadCount = Math.min(12, asset.frameCount);
      let loadedAny = false;
      for (let i = 1; i <= preloadCount; i++) {
        const img = new Image();
        img.onload = () => {
          frameCacheRef.current.set(i, img);
          if (!loadedAny) {
            loadedAny = true;
            setLoadState("ready");
          }
        };
        img.onerror = () => {
          if (i === 1 && !loadedAny) setLoadState("missing");
        };
        img.src = formatSequenceUrl(asset.sequencePattern, i);
      }
    }
  }, [asset]);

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

      let activeImg: HTMLImageElement | null = stillImgRef.current;
      if (asset.kind === "image-sequence" && asset.frameCount) {
        const targetIdx = Math.max(
          1,
          Math.min(asset.frameCount, Math.round(1 + progress * (asset.frameCount - 1)))
        );
        activeImg = frameCacheRef.current.get(targetIdx) ?? frameCacheRef.current.get(1) ?? null;
      }

      if (activeImg && activeImg.naturalWidth > 0) {
        const pad = rect.width < 640 ? 4 : 8;
        const availW = rect.width - pad * 2;
        const availH = rect.height - pad * 2;
        const imgRatio = activeImg.naturalWidth / activeImg.naturalHeight;
        const boxRatio = availW / availH;

        let drawW = availW;
        let drawH = availH;
        if (imgRatio > boxRatio) {
          drawH = availW / imgRatio;
        } else {
          drawW = availH * imgRatio;
        }

        const subtleScale = 1 + Math.min(0.03, progress * 0.03);
        const scaledW = drawW * subtleScale;
        const scaledH = drawH * subtleScale;
        const dx = (rect.width - scaledW) / 2;
        const dy = (rect.height - scaledH) / 2;

        ctx.drawImage(activeImg, dx, dy, scaledW, scaledH);

        // Feather strictly inside the drawn image square so no rectangular border ever shows
        if (featherEdges) {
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
  }, [asset, loadState, progress, featherEdges]);

  if (loadState === "missing") {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#D89AA8]/50 bg-[#EFEBE2] p-8 text-center ${className}`}
      >
        <p className="font-sans text-xs font-medium uppercase tracking-[0.2em] text-[#7A4D5F]">
          Asset Not Yet Supplied
        </p>
        <p className="mt-2 max-w-sm font-serif text-lg text-[#361B28]">
          {asset.title}
        </p>
        <p className="mt-1 max-w-sm font-sans text-xs text-[#52303F]">
          {asset.missingAssetNote ?? `Expected asset at ${asset.stillSrc ?? asset.sequencePattern}`}
        </p>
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
