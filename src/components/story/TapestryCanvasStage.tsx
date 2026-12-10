"use client";

import React, { useEffect, useRef } from "react";
import { StitchSegment } from "@/lib/yarn/crochetPrimitives";
import {
  CameraProjection,
  getTapestryWorld,
  segProgress,
  TIMELINE,
  WORLD_ANCHORS,
} from "@/lib/yarn/tapestryWorld";
import {
  buildPolyline,
  clamp01,
  drawTactileYarnCurve,
  lerp,
  smoothstep,
  YARN_TONES,
} from "@/lib/yarn/yarnEngine";

export interface TapestryCanvasStageProps {
  progress: number;
  projection: CameraProjection;
  activePetal: number | null;
  touchedBloomId: string | null;
  bloomPulseAt: number;
  hugAmount: number;
  envelopeOpenAmount: number;
  threadDragOffset: number;
  bookOverlayOpacity: number;
  bookmarkFlutterAt: number;
}

function drawStitchSegmentList(
  ctx: CanvasRenderingContext2D,
  segments: StitchSegment[],
  localProgress: number,
  tone: (typeof YARN_TONES)[keyof typeof YARN_TONES],
  cameraScale: number,
  alpha = 1,
  glow = 0
) {
  for (const seg of segments) {
    const p = clamp01((localProgress - seg.startAt) / Math.max(0.001, seg.endAt - seg.startAt));
    if (p <= 0.002) continue;
    drawTactileYarnCurve(ctx, seg.curve, {
      width: seg.width,
      tone,
      progress: p,
      alpha,
      cameraScale,
      seed: seg.seed,
      glow,
      showFuzz: cameraScale > 0.55,
    });
  }
}

export const TapestryCanvasStage: React.FC<TapestryCanvasStageProps> = ({
  progress,
  projection,
  activePetal,
  touchedBloomId,
  bloomPulseAt,
  hugAmount,
  envelopeOpenAmount,
  threadDragOffset,
  bookOverlayOpacity,
  bookmarkFlutterAt,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const targetW = Math.round(vw * dpr);
    const targetH = Math.round(vh * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);

    // Subtle warm linen glow behind comfort corner while hugging
    if (hugAmount > 0.01) {
      const grad = ctx.createRadialGradient(
        vw * 0.5,
        vh * 0.46,
        10,
        vw * 0.5,
        vh * 0.46,
        Math.max(vw, vh) * 0.65
      );
      grad.addColorStop(0, `rgba(248, 226, 218, ${hugAmount * 0.85})`);
      grad.addColorStop(0.55, `rgba(246, 232, 224, ${hugAmount * 0.45})`);
      grad.addColorStop(1, "rgba(243, 238, 230, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, vw, vh);
    }

    // Before scroll passes chapter 1 threshold, keep canvas completely empty
    if (progress <= TIMELINE.threadStart + 0.002) {
      return;
    }

    const world = getTapestryWorld();
    const { scale, offsetX, offsetY } = projection;

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Subtle soft circular blanket halo under whole heart tapestry in Final Reveal
    const grandZoomReveal = smoothstep(TIMELINE.grandZoomStart, TIMELINE.grandZoomEnd, progress);
    if (grandZoomReveal > 0.02) {
      const hc = WORLD_ANCHORS.grandHeartCenter;
      const halo = ctx.createRadialGradient(hc.x, hc.y, 40, hc.x, hc.y, 560);
      halo.addColorStop(0, `rgba(255, 250, 244, ${grandZoomReveal * 0.68})`);
      halo.addColorStop(0.75, `rgba(245, 236, 226, ${grandZoomReveal * 0.25})`);
      halo.addColorStop(1, "rgba(243, 238, 230, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(hc.x, hc.y, 560, 0, Math.PI * 2);
      ctx.fill();
    }

    // ------------------------------------------------------------------
    // CHAPTER 2 -> FINALE: Single Unbroken Entry Strand Reeling Upward Into Bouquet Knot
    // ------------------------------------------------------------------
    const entryP = segProgress(progress, TIMELINE.threadStart, TIMELINE.threadEnd);
    const tailReel = smoothstep(0.16, 0.275, progress);
    if (entryP > 0) {
      drawTactileYarnCurve(ctx, world.entryUnified, {
        width: 6.2,
        tone: YARN_TONES.dustyRose,
        startProgress: tailReel * world.entryReelStopFrac,
        progress: entryP,
        alpha: 1,
        cameraScale: scale,
        seed: 77,
      });
    }

    // ------------------------------------------------------------------
    // CHAPTER 3: Hero 5-Petal Interactive Crochet Flower
    // ------------------------------------------------------------------
    const flowerP = segProgress(progress, TIMELINE.flowerStart, TIMELINE.flowerEnd);
    if (flowerP > 0) {
      drawStitchSegmentList(
        ctx,
        world.heroFlower.ringStitches,
        flowerP,
        YARN_TONES.dustyRose,
        scale
      );

      for (const petal of world.heroFlower.petals) {
        const isActive = activePetal === petal.index;
        if (isActive) {
          ctx.save();
          const cx = world.heroFlower.center.x;
          const cy = world.heroFlower.center.y;
          ctx.translate(cx, cy);
          ctx.scale(1.045, 1.045);
          ctx.translate(-cx, -cy);
        }
        drawStitchSegmentList(
          ctx,
          petal.stitches,
          flowerP,
          isActive ? YARN_TONES.dustyRoseSoft : YARN_TONES.dustyRose,
          scale,
          1,
          isActive ? 0.9 : 0
        );
        if (isActive) {
          ctx.restore();
        }
      }
    }

    // ------------------------------------------------------------------
    // CHAPTER 4: Assembled Crochet Bouquet (Tulips, Lavender, Daisies, Sage)
    // ------------------------------------------------------------------
    const bouquetP = segProgress(progress, TIMELINE.bouquetStart, TIMELINE.bouquetEnd);
    if (bouquetP > 0) {
      const now = performance.now();
      const pulseAge = Math.max(0, (now - bloomPulseAt) / 1000);

      for (const bloom of world.bouquet.blooms) {
        const isTouched = touchedBloomId === bloom.id && pulseAge < 1.2;
        const bobOffset = isTouched ? Math.sin(pulseAge * Math.PI * 3) * (1 - pulseAge / 1.2) * 5 : 0;

        ctx.save();
        if (bobOffset !== 0) {
          ctx.translate(0, -Math.abs(bobOffset));
        }

        drawStitchSegmentList(ctx, bloom.sageParts, bouquetP, YARN_TONES.sageGreen, scale);
        drawStitchSegmentList(
          ctx,
          bloom.bloomParts,
          bouquetP,
          YARN_TONES[bloom.toneKey],
          scale,
          1,
          isTouched ? 0.8 : 0
        );
        if (bloom.centerParts) {
          drawStitchSegmentList(ctx, bloom.centerParts, bouquetP, YARN_TONES.butterYellow, scale);
        }
        ctx.restore();
      }

      drawStitchSegmentList(
        ctx,
        world.bouquet.tieRibbon,
        bouquetP,
        YARN_TONES.dustyRose,
        scale
      );
    }

    // ------------------------------------------------------------------
    // BRIDGE 4 -> 5: Continuous Braided Yarn Across Upper Heart Cleft
    // ------------------------------------------------------------------
    const bridgeP = segProgress(progress, TIMELINE.bridgeToBookStart, TIMELINE.bridgeToBookEnd);
    if (bridgeP > 0) {
      drawStitchSegmentList(
        ctx,
        world.bridgeToBook,
        bridgeP,
        YARN_TONES.dustyRose,
        scale
      );
    }

    // ------------------------------------------------------------------
    // CHAPTER 5: Stitched Handmade Book Base & Crochet Flower Bookmark
    // ------------------------------------------------------------------
    const bookStitchP = segProgress(progress, TIMELINE.bookStitchStart, TIMELINE.bookStitchEnd);
    if (bookStitchP > 0) {
      const bk = WORLD_ANCHORS.bookCenter;
      const bw = 196;
      const bh = 138;
      // Fade out canvas static closed cover completely when interactive 3D book is active
      const coverAlpha = Math.max(0, 1 - bookOverlayOpacity * 1.15);

      // Cloth linen cover card fades in gently as border stitches complete
      const clothFillAlpha = smoothstep(0.18, 0.65, bookStitchP) * coverAlpha;
      if (clothFillAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = clothFillAlpha;
        // Soft book shadow on linen table
        ctx.fillStyle = "rgba(92, 71, 63, 0.14)";
        ctx.beginPath();
        ctx.roundRect(bk.x - bw / 2 - 4, bk.y - bh / 2 + 7, bw, bh, 8);
        ctx.fill();

        // Cream wool-felt book cover
        ctx.fillStyle = "#F7F1E7";
        ctx.beginPath();
        ctx.roundRect(bk.x - bw / 2, bk.y - bh / 2, bw, bh, 7);
        ctx.fill();

        // Warm dusty-rose spine band
        ctx.fillStyle = "rgba(185, 130, 148, 0.16)";
        ctx.beginPath();
        ctx.roundRect(bk.x - bw / 2, bk.y - bh / 2, 24, bh, [7, 0, 0, 7]);
        ctx.fill();

        // Embossed minimal stitched rectangle & spine title hint
        ctx.strokeStyle = "rgba(185, 130, 148, 0.45)";
        ctx.lineWidth = 1.4;
        ctx.strokeRect(bk.x - bw / 2 + 34, bk.y - bh / 2 + 16, bw - 50, bh - 32);

        ctx.fillStyle = "#6F4E5D";
        ctx.font = 'italic 500 15px "Cormorant Garamond", Georgia, serif';
        ctx.textAlign = "center";
        ctx.fillText("My Favourite Story", bk.x + 10, bk.y + 4);
        ctx.restore();
      }

      // Braided book border & binding loops
      drawStitchSegmentList(
        ctx,
        world.bookCanvasStitches.coverBorder,
        clamp01(bookStitchP / 0.72),
        YARN_TONES.dustyRose,
        scale,
        coverAlpha
      );

      drawStitchSegmentList(
        ctx,
        world.bookCanvasStitches.spineCords,
        bookStitchP,
        YARN_TONES.dustyRoseSoft,
        scale,
        coverAlpha
      );

      // Bookmark always stays visible in zoomed-out reveal (plus gentle flutter if touched)
      const flutterAge = Math.max(0, (performance.now() - bookmarkFlutterAt) / 1000);
      const flutter = flutterAge < 1.0 ? Math.sin(flutterAge * Math.PI * 3) * (1 - flutterAge) * 5 : 0;
      ctx.save();
      if (flutter !== 0) ctx.translate(flutter * 0.4, -Math.abs(flutter));
      const bmP = smoothstep(0.45, 1.0, bookStitchP);
      if (bmP > 0.01) {
        drawTactileYarnCurve(ctx, world.bookCanvasStitches.bookmarkStem, {
          width: 4.0,
          tone: YARN_TONES.sageGreen,
          progress: bmP,
          alpha: coverAlpha,
          cameraScale: scale,
          seed: 552,
        });
        drawStitchSegmentList(
          ctx,
          world.bookCanvasStitches.bookmarkFlower.ringStitches,
          bmP,
          YARN_TONES.dustyRose,
          scale,
          coverAlpha
        );
        for (const p of world.bookCanvasStitches.bookmarkFlower.petals) {
          drawStitchSegmentList(ctx, p.stitches, bmP, YARN_TONES.dustyRoseSoft, scale, coverAlpha);
        }
      }
      ctx.restore();
    }

    // ------------------------------------------------------------------
    // TRAIL 5 -> 6: Continuous Yarn Descending to Comfort Heart
    // ------------------------------------------------------------------
    const trailHeartP = segProgress(progress, TIMELINE.trailToHeartStart, TIMELINE.trailToHeartEnd);
    if (trailHeartP > 0) {
      drawTactileYarnCurve(ctx, world.trailToHeart, {
        width: 5.8,
        tone: YARN_TONES.dustyRose,
        progress: trailHeartP,
        cameraScale: scale,
        seed: 588,
      });
    }

    // ------------------------------------------------------------------
    // CHAPTER 6: Concentric Crochet Comfort Heart & Blanket Embrace Swirls
    // ------------------------------------------------------------------
    const heartP = segProgress(progress, TIMELINE.heartBuildStart, TIMELINE.heartBuildEnd);
    if (heartP > 0) {
      const hc = WORLD_ANCHORS.comfortHeartCenter;
      const heartScale = 1 + hugAmount * 0.14;

      // Blanket swirls unfurl smoothly as visitor holds "Hold for a hug"
      const swirlGrowth = hugAmount;
      if (swirlGrowth > 0.01) {
        for (const swirl of world.comfortHeart.hugBlanketSwirls) {
          drawTactileYarnCurve(ctx, swirl.curve, {
            width: swirl.width,
            tone: YARN_TONES.dustyRoseSoft,
            progress: swirlGrowth,
            alpha: 0.45 + hugAmount * 0.5,
            cameraScale: scale,
            seed: swirl.seed,
            glow: hugAmount * 0.75,
          });
        }
      }

      ctx.save();
      ctx.translate(hc.x, hc.y);
      ctx.scale(heartScale, heartScale);
      ctx.translate(-hc.x, -hc.y);

      drawStitchSegmentList(
        ctx,
        world.comfortHeart.rounds,
        heartP,
        YARN_TONES.dustyRose,
        scale,
        1,
        hugAmount * 0.85
      );
      ctx.restore();
    }

    // ------------------------------------------------------------------
    // TRAIL 6 -> 7: Continuous Yarn Leading Down to Envelope
    // ------------------------------------------------------------------
    const trailEnvP = segProgress(progress, TIMELINE.trailToEnvelopeStart, TIMELINE.trailToEnvelopeEnd);
    if (trailEnvP > 0) {
      drawTactileYarnCurve(ctx, world.trailToEnvelope, {
        width: 5.8,
        tone: YARN_TONES.dustyRose,
        progress: trailEnvP,
        cameraScale: scale,
        seed: 690,
      });
    }

    // ------------------------------------------------------------------
    // CHAPTER 7: Handcrafted Stitched Envelope & Loose Pullable Thread
    // ------------------------------------------------------------------
    const envP = segProgress(progress, TIMELINE.envelopeBuildStart, TIMELINE.envelopeBuildEnd);
    if (envP > 0) {
      const e = world.envelope;
      const x0 = e.center.x - e.width / 2;
      const y0 = e.center.y - e.height / 2;

      // Linen paper card body fades in smoothly as edges stitch
      const cardAlpha = smoothstep(0.15, 0.58, envP);
      if (cardAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = cardAlpha;
        // Shadow
        ctx.fillStyle = "rgba(92, 71, 63, 0.14)";
        ctx.beginPath();
        ctx.roundRect(x0 - 3, y0 + 7, e.width, e.height, 7);
        ctx.fill();

        // Main pocket cream linen
        ctx.fillStyle = "#F8F2E8";
        ctx.beginPath();
        ctx.roundRect(x0, y0, e.width, e.height, 6);
        ctx.fill();

        // If envelope flap opens, show peeking letter card edge inside!
        if (envelopeOpenAmount > 0.05) {
          ctx.fillStyle = "#FFFDF8";
          ctx.strokeStyle = "rgba(185, 130, 148, 0.35)";
          ctx.lineWidth = 1.2;
          const peekLift = envelopeOpenAmount * 36;
          ctx.beginPath();
          ctx.roundRect(x0 + 16, y0 - peekLift + 8, e.width - 32, e.height * 0.72, 4);
          ctx.fill();
          ctx.stroke();
        }

        // Dynamic triangular top flap (interpolates smoothly between closed down & lifted upward)
        const tipY = lerp(e.center.y + 16, y0 - 72, envelopeOpenAmount);
        ctx.fillStyle = envelopeOpenAmount > 0.5 ? "#EFE6D8" : "#F3EBE0";
        ctx.beginPath();
        ctx.moveTo(x0 + 3, y0 + 3);
        ctx.lineTo(e.center.x, tipY);
        ctx.lineTo(x0 + e.width - 3, y0 + 3);
        ctx.closePath();
        ctx.fill();
        if (envelopeOpenAmount > 0.08) {
          ctx.strokeStyle = "rgba(185, 130, 148, 0.4)";
          ctx.stroke();
        }
        ctx.restore();
      }

      // Braided outer border & pocket seam links
      drawStitchSegmentList(
        ctx,
        e.bodyBorderLinks,
        clamp01(envP / 0.62),
        YARN_TONES.dustyRose,
        scale
      );

      drawStitchSegmentList(
        ctx,
        e.innerFoldLinks,
        clamp01((envP - 0.32) / 0.4),
        YARN_TONES.dustyRoseSoft,
        scale
      );

      // Flap edge stitch follows dynamic flap opening smoothly
      if (envelopeOpenAmount < 0.08) {
        drawStitchSegmentList(
          ctx,
          e.flapTrimLinks,
          clamp01((envP - 0.45) / 0.35),
          YARN_TONES.dustyRose,
          scale
        );
      }

      // Wool knot button + loose curled pull thread (stretches downward smoothly when pulled)
      const tailP = clamp01((envP - 0.68) / 0.32);
      if (tailP > 0.01) {
        drawTactileYarnCurve(ctx, e.buttonKnot, {
          width: 5.5,
          tone: YARN_TONES.dustyRose,
          progress: clamp01(tailP * 1.4),
          alpha: 1 - envelopeOpenAmount * 0.65,
          cameraScale: scale,
          seed: 704,
        });

        const dragY = threadDragOffset;
        const dynamicTail =
          dragY > 1
            ? buildPolyline(
                [
                  { x: e.center.x, y: e.center.y + 18 },
                  { x: e.center.x - 4, y: e.center.y + 44 + dragY * 0.35 },
                  { x: e.center.x + 4, y: e.center.y + 68 + dragY * 0.65 },
                  { x: e.center.x, y: e.center.y + 92 + dragY * 0.9 },
                  { x: e.center.x + 4, y: e.center.y + 114 + dragY },
                ],
                6
              )
            : e.loosePullThread;

        drawTactileYarnCurve(ctx, dynamicTail, {
          width: 5.6,
          tone: YARN_TONES.dustyRose,
          progress: tailP,
          cameraScale: scale,
          seed: 705,
        });
      }
    }

    // ------------------------------------------------------------------
    // FINAL SECRET REVEAL: Continuous Chained Perimeter Uniting Entire Heart
    // ------------------------------------------------------------------
    const grandBorderP = segProgress(progress, TIMELINE.heartOutlineStart, TIMELINE.heartOutlineEnd);
    if (grandBorderP > 0) {
      // Connect envelope loose tail tip cleanly down into bottom tip of grand heart
      const leadJoin = buildPolyline(
        [world.envelope.pullHandleWorldPos, WORLD_ANCHORS.heartBottomTip],
        4
      );
      drawTactileYarnCurve(ctx, leadJoin, {
        width: 5.8,
        tone: YARN_TONES.dustyRose,
        progress: clamp01(grandBorderP * 8),
        cameraScale: scale,
        seed: 899,
      });

      drawStitchSegmentList(
        ctx,
        world.grandHeartPerimeter,
        grandBorderP,
        YARN_TONES.dustyRose,
        scale
      );
    }

    ctx.restore();
  }, [
    progress,
    projection,
    activePetal,
    touchedBloomId,
    bloomPulseAt,
    hugAmount,
    envelopeOpenAmount,
    threadDragOffset,
    bookOverlayOpacity,
    bookmarkFlutterAt,
  ]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 h-[100dvh] w-full"
    />
  );
};
