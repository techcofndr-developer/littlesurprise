import {
  buildClosedPolyline,
  buildPolyline,
  clamp01,
  lerp,
  Point2D,
  PolylineCurve,
  seededRandom,
} from "./yarnEngine";

export interface StitchSegment {
  curve: PolylineCurve;
  width: number;
  startAt: number; // normalized [0, 1] inside parent object's construction window
  endAt: number;
  seed: number;
}

/** Sample point and unit tangent at arc-length distance along a curve */
function sampleCurveFrame(curve: PolylineCurve, dist: number): { pt: Point2D; tx: number; ty: number } {
  const d = Math.max(0, Math.min(curve.totalLength, dist));
  for (let i = 1; i < curve.points.length; i++) {
    if (curve.cumLengths[i] >= d || i === curve.points.length - 1) {
      const d0 = curve.cumLengths[i - 1];
      const d1 = curve.cumLengths[i];
      const f = clamp01((d - d0) / Math.max(0.0001, d1 - d0));
      const a = curve.points[i - 1];
      const b = curve.points[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return {
        pt: { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) },
        tx: (b.x - a.x) / len,
        ty: (b.y - a.y) / len,
      };
    }
  }
  return { pt: curve.points[0] ?? { x: 0, y: 0 }, tx: 1, ty: 0 };
}

/**
 * Generates an interlocking braid of rounded teardrop crochet chain links along a backbone curve.
 * Every link is a soft, C1-continuous closed oval loop flowing along the curve direction,
 * overlapping gently into the next stitch without any spiky sawtooth zigzags.
 */
export function buildBraidedChainLinks(
  backbone: PolylineCurve,
  pitch = 18,
  linkWidth = 4.6,
  yarnWidth = 5.2,
  seed = 11,
  startWindow = 0,
  endWindow = 1
): StitchSegment[] {
  if (backbone.totalLength < 6) return [];
  const rand = seededRandom(seed);
  const count = Math.max(2, Math.round(backbone.totalLength / pitch));
  const actualPitch = backbone.totalLength / count;
  const linkLen = actualPitch * 1.48; // ~32% natural stitch overlap
  const segments: StitchSegment[] = [];

  for (let i = 0; i < count; i++) {
    const baseDist = i * actualPitch;
    const fStart = startWindow + (i / count) * (endWindow - startWindow);
    const fEnd = startWindow + ((i + 1.15) / count) * (endWindow - startWindow);
    const sideSkew = (i % 2 === 0 ? 1 : -1) * 0.14;
    const wMod = linkWidth * (0.92 + rand() * 0.16);

    const a = sampleCurveFrame(backbone, baseDist);
    const m = sampleCurveFrame(backbone, Math.min(backbone.totalLength, baseDist + linkLen * 0.48));
    const b = sampleCurveFrame(backbone, Math.min(backbone.totalLength, baseDist + linkLen));

    const nx = -m.ty;
    const ny = m.tx;
    const tiltShift = wMod * sideSkew;

    // Soft teardrop chain link: anchored at a -> rounds left cheek -> rounded nose at b -> right cheek -> a
    const linkCurve = buildClosedPolyline(
      [
        a.pt,
        {
          x: m.pt.x + nx * (wMod * 0.96 + tiltShift),
          y: m.pt.y + ny * (wMod * 0.96 + tiltShift),
        },
        b.pt,
        {
          x: m.pt.x - nx * (wMod * 0.96 - tiltShift),
          y: m.pt.y - ny * (wMod * 0.96 - tiltShift),
        },
      ],
      6
    );

    segments.push({
      curve: linkCurve,
      width: yarnWidth,
      startAt: clamp01(fStart),
      endAt: clamp01(Math.min(1, fEnd)),
      seed: seed + i * 3,
    });
  }

  return segments;
}

/** Build a smooth soft rounded teardrop/U-arch stitch loop from an anchor pointing outward along (dx, dy) */
function buildTeardropArch(
  originX: number,
  originY: number,
  angle: number,
  length: number,
  bellyWidth: number,
  spreadBase = 4.5,
  asClosedTear = false
): PolylineCurve {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const nx = -dy;
  const ny = dx;

  const leftAnchor = { x: originX + nx * spreadBase, y: originY + ny * spreadBase };
  const rightAnchor = { x: originX - nx * spreadBase, y: originY - ny * spreadBase };

  const leftWaist = {
    x: originX + dx * (length * 0.45) + nx * (bellyWidth * 0.86),
    y: originY + dy * (length * 0.45) + ny * (bellyWidth * 0.86),
  };
  const leftShoulder = {
    x: originX + dx * (length * 0.86) + nx * (bellyWidth * 0.54),
    y: originY + dy * (length * 0.86) + ny * (bellyWidth * 0.54),
  };
  const apex = {
    x: originX + dx * length,
    y: originY + dy * length,
  };
  const rightShoulder = {
    x: originX + dx * (length * 0.86) - nx * (bellyWidth * 0.54),
    y: originY + dy * (length * 0.86) - ny * (bellyWidth * 0.54),
  };
  const rightWaist = {
    x: originX + dx * (length * 0.45) - nx * (bellyWidth * 0.86),
    y: originY + dy * (length * 0.45) - ny * (bellyWidth * 0.86),
  };

  if (asClosedTear) {
    return buildClosedPolyline(
      [
        { x: originX, y: originY },
        leftWaist,
        leftShoulder,
        apex,
        rightShoulder,
        rightWaist,
      ],
      8
    );
  }

  return buildPolyline(
    [leftAnchor, leftWaist, leftShoulder, apex, rightShoulder, rightWaist, rightAnchor],
    9
  );
}

export interface PetalSpec {
  index: number;
  angle: number;
  tipPoint: Point2D;
  centerPoint: Point2D;
  stitches: StitchSegment[];
}

export interface MagicFlowerGeometry {
  center: Point2D;
  ringStitches: StitchSegment[];
  petals: PetalSpec[];
}

/**
 * Builds Chapter 3's detailed 5-petal crochet flower using smooth rounded teardrop & U-arch loops:
 * - Soft coiled magic circle center
 * - 10 rounded overlapping single-crochet collar loops around the center ring
 * - Smooth braided collar border
 * - 5 interactive petals formed from nested plump wool arches + softly pillowed outer loops
 */
export function buildDetailedMagicFlower(
  cx: number,
  cy: number,
  scale = 1,
  seed = 101
): MagicFlowerGeometry {
  const rand = seededRandom(seed);
  const ringStitches: StitchSegment[] = [];

  // 1. Magic ring core spiral (0.00 -> 0.14)
  const corePts: Point2D[] = [];
  for (let i = 0; i <= 22; i++) {
    const t = i / 22;
    const a = t * Math.PI * 3.1;
    const r = (3.5 + t * 9.5) * scale;
    corePts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  ringStitches.push({
    curve: buildPolyline(corePts, 7),
    width: 5.8 * scale,
    startAt: 0.0,
    endAt: 0.14,
    seed: seed + 1,
  });

  // 2. Ten soft rounded U-loops forming the magic center ring (0.10 -> 0.34)
  const ringLoopCount = 10;
  for (let i = 0; i < ringLoopCount; i++) {
    const a = (i / ringLoopCount) * Math.PI * 2 - Math.PI * 0.5 + (rand() - 0.5) * 0.05;
    const rStart = 8.5 * scale;
    const archLen = (15.5 + (rand() - 0.5) * 1.4) * scale;
    const fStart = 0.1 + (i / ringLoopCount) * 0.22;
    const fEnd = Math.min(0.36, fStart + 0.048);

    ringStitches.push({
      curve: buildTeardropArch(
        cx + Math.cos(a) * rStart,
        cy + Math.sin(a) * rStart,
        a,
        archLen,
        6.2 * scale,
        3.0 * scale,
        false
      ),
      width: 5.4 * scale,
      startAt: fStart,
      endAt: fEnd,
      seed: seed + 20 + i,
    });
  }

  // 3. Soft braided crown collar uniting the center ring (0.28 -> 0.40)
  const collarPts: Point2D[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI * 2 - Math.PI * 0.5;
    const r = (23.0 + (rand() - 0.5) * 0.9) * scale;
    collarPts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
  }
  const collarCurve = buildPolyline(collarPts, 7);
  ringStitches.push(
    ...buildBraidedChainLinks(collarCurve, 13 * scale, 3.6 * scale, 4.6 * scale, seed + 45, 0.28, 0.4)
  );

  // 4. Five organic crochet petals constructed sequentially with layered rounded arches (0.38 -> 1.00)
  const petals: PetalSpec[] = [];
  const petalCount = 5;
  const petalStartWindow = 0.38;
  const petalSpan = (1.0 - petalStartWindow) / petalCount;

  for (let p = 0; p < petalCount; p++) {
    const pStart = petalStartWindow + p * petalSpan;
    const pSpan = petalSpan;
    const baseAngle = -Math.PI / 2 + (p / petalCount) * Math.PI * 2 + (rand() - 0.5) * 0.045;
    const petalLen = (67 + (rand() - 0.5) * 3.5) * scale;
    const anchorR = 22.5 * scale;
    const ox = cx + Math.cos(baseAngle) * anchorR;
    const oy = cy + Math.sin(baseAngle) * anchorR;

    const petalStitches: StitchSegment[] = [];

    // Layer A: Soft inner core loop (compact teardrop inside base of petal)
    petalStitches.push({
      curve: buildTeardropArch(
        ox,
        oy,
        baseAngle,
        petalLen * 0.54,
        11.5 * scale,
        4.2 * scale,
        false
      ),
      width: 5.5 * scale,
      startAt: pStart,
      endAt: pStart + pSpan * 0.32,
      seed: seed + 100 + p * 10 + 1,
    });

    // Layer B: Left & Right overlapping side wool arches giving lush double-crochet texture
    petalStitches.push({
      curve: buildTeardropArch(
        ox + Math.cos(baseAngle - 0.4) * (2.5 * scale),
        oy + Math.sin(baseAngle - 0.4) * (2.5 * scale),
        baseAngle - 0.16,
        petalLen * 0.84,
        15.5 * scale,
        5.0 * scale,
        false
      ),
      width: 5.5 * scale,
      startAt: pStart + pSpan * 0.2,
      endAt: pStart + pSpan * 0.52,
      seed: seed + 100 + p * 10 + 2,
    });

    petalStitches.push({
      curve: buildTeardropArch(
        ox + Math.cos(baseAngle + 0.4) * (2.5 * scale),
        oy + Math.sin(baseAngle + 0.4) * (2.5 * scale),
        baseAngle + 0.16,
        petalLen * 0.84,
        15.5 * scale,
        5.0 * scale,
        false
      ),
      width: 5.5 * scale,
      startAt: pStart + pSpan * 0.38,
      endAt: pStart + pSpan * 0.68,
      seed: seed + 100 + p * 10 + 3,
    });

    // Layer C: Outer soft gently scalloped petal silhouette framing the full petal plumply
    const dx = Math.cos(baseAngle);
    const dy = Math.sin(baseAngle);
    const nx = -dy;
    const ny = dx;

    const outerPts: Point2D[] = [
      { x: ox + nx * 9 * scale, y: oy + ny * 9 * scale },
      {
        x: ox + dx * (petalLen * 0.36) + nx * (22.5 * scale),
        y: oy + dy * (petalLen * 0.36) + ny * (22.5 * scale),
      },
      {
        x: ox + dx * (petalLen * 0.72) + nx * (24.0 * scale),
        y: oy + dy * (petalLen * 0.72) + ny * (24.0 * scale),
      },
      {
        x: ox + dx * (petalLen * 0.94) + nx * (13.5 * scale),
        y: oy + dy * (petalLen * 0.94) + ny * (13.5 * scale),
      },
      {
        x: ox + dx * (petalLen * 1.02),
        y: oy + dy * (petalLen * 1.02),
      },
      {
        x: ox + dx * (petalLen * 0.94) - nx * (13.5 * scale),
        y: oy + dy * (petalLen * 0.94) - ny * (13.5 * scale),
      },
      {
        x: ox + dx * (petalLen * 0.72) - nx * (24.0 * scale),
        y: oy + dy * (petalLen * 0.72) - ny * (24.0 * scale),
      },
      {
        x: ox + dx * (petalLen * 0.36) - nx * (22.5 * scale),
        y: oy + dy * (petalLen * 0.36) - ny * (22.5 * scale),
      },
      { x: ox - nx * 9 * scale, y: oy - ny * 9 * scale },
    ];

    // Add braided chain links gently around the outer arch on full scale
    const outerCurve = buildPolyline(outerPts, 9);
    if (scale >= 0.7) {
      petalStitches.push({
        curve: outerCurve,
        width: 5.8 * scale,
        startAt: pStart + pSpan * 0.56,
        endAt: pStart + pSpan * 0.88,
        seed: seed + 100 + p * 10 + 4,
      });
      // Delicate crown picot/chain scallops along upper petal dome only
      const domeArc = buildPolyline(outerPts.slice(1, 8), 8);
      petalStitches.push(
        ...buildBraidedChainLinks(
          domeArc,
          14 * scale,
          3.4 * scale,
          4.4 * scale,
          seed + 100 + p * 10 + 5,
          pStart + pSpan * 0.72,
          pStart + pSpan * 1.0
        )
      );
    } else {
      petalStitches.push({
        curve: outerCurve,
        width: 5.5 * scale,
        startAt: pStart + pSpan * 0.55,
        endAt: pStart + pSpan * 1.0,
        seed: seed + 100 + p * 10 + 4,
      });
    }

    petals.push({
      index: p,
      angle: baseAngle,
      centerPoint: {
        x: cx + dx * (anchorR + petalLen * 0.54),
        y: cy + dy * (anchorR + petalLen * 0.54),
      },
      tipPoint: {
        x: cx + dx * (anchorR + petalLen),
        y: cy + dy * (anchorR + petalLen),
      },
      stitches: petalStitches,
    });
  }

  return { center: { x: cx, y: cy }, ringStitches, petals };
}

export interface BouquetBloom {
  id: string;
  label: string;
  center: Point2D;
  radius: number;
  toneKey: "dustyRose" | "dustyRoseSoft" | "softLavender" | "butterYellow" | "creamWool";
  sageParts: StitchSegment[];
  bloomParts: StitchSegment[];
  centerParts?: StitchSegment[];
}

export interface BouquetGeometry {
  blooms: BouquetBloom[];
  tieRibbon: StitchSegment[];
  baseStemPoint: Point2D;
}

/**
 * Builds Chapter 4's asymmetrical handcrafted crochet bouquet using smooth soft C/S stems,
 * rounded cupped tulips, braided daisies, teardrop lavender buds, and fluid wool ribbon bow.
 */
export function buildCrochetBouquet(heroCenter: Point2D, baseTie: Point2D): BouquetGeometry {
  const blooms: BouquetBloom[] = [];

  const makeStemCurve = (head: Point2D, tail: Point2D, bendX: number): PolylineCurve => {
    const mid = {
      x: (head.x + tail.x) * 0.5 + bendX,
      y: (head.y + tail.y) * 0.5,
    };
    return buildPolyline([tail, mid, head], 14);
  };

  const makeSmoothLeaf = (
    origin: Point2D,
    angle: number,
    len: number,
    seed: number,
    startAt: number,
    endAt: number
  ): StitchSegment[] => {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const tip = { x: origin.x + dx * len, y: origin.y + dy * len };
    const midSpine = buildPolyline(
      [origin, { x: origin.x + dx * len * 0.55, y: origin.y + dy * len * 0.55 }, tip],
      10
    );

    const outerLeaf = buildTeardropArch(origin.x, origin.y, angle, len, len * 0.25, 2.2, false);
    const innerLeaf = buildTeardropArch(
      origin.x + dx * len * 0.14,
      origin.y + dy * len * 0.14,
      angle,
      len * 0.66,
      len * 0.14,
      1.6,
      false
    );

    const span = endAt - startAt;
    return [
      { curve: outerLeaf, width: 4.8, startAt, endAt: startAt + span * 0.72, seed },
      { curve: innerLeaf, width: 4.2, startAt: startAt + span * 0.35, endAt: startAt + span * 0.88, seed: seed + 1 },
      { curve: midSpine, width: 3.8, startAt: startAt + span * 0.55, endAt, seed: seed + 2 },
    ];
  };

  const makeTulipParts = (head: Point2D, tilt: number, seedBase: number, start: number, end: number): StitchSegment[] => {
    const span = end - start;
    const cupOriginLeft = {
      x: head.x + Math.cos(tilt + Math.PI) * 3 - Math.sin(tilt) * 4,
      y: head.y + Math.sin(tilt + Math.PI) * 3 + Math.cos(tilt) * 4,
    };
    return [
      // Center inner plump cup petal
      {
        curve: buildTeardropArch(head.x, head.y, -Math.PI / 2 + tilt, 48, 13.5, 4.5, false),
        width: 5.8,
        startAt: start,
        endAt: start + span * 0.52,
        seed: seedBase,
      },
      // Left embracing tulip petal
      {
        curve: buildTeardropArch(cupOriginLeft.x, cupOriginLeft.y, -Math.PI / 2 + tilt - 0.22, 43, 11.5, 4.0, false),
        width: 5.6,
        startAt: start + span * 0.28,
        endAt: start + span * 0.78,
        seed: seedBase + 1,
      },
      // Right embracing tulip petal
      {
        curve: buildTeardropArch(head.x + 2, head.y, -Math.PI / 2 + tilt + 0.22, 43, 11.5, 4.0, false),
        width: 5.6,
        startAt: start + span * 0.52,
        endAt: end,
        seed: seedBase + 2,
      },
    ];
  };

  // Tulip 1 (left shoulder)
  {
    const head = { x: heroCenter.x - 104, y: heroCenter.y - 38 };
    const stem = makeStemCurve(head, baseTie, -26);
    blooms.push({
      id: "tulip-left",
      label: "A soft blush tulip",
      center: { x: head.x - 4, y: head.y - 24 },
      radius: 36,
      toneKey: "dustyRoseSoft",
      sageParts: [
        { curve: stem, width: 5.0, startAt: 0.0, endAt: 0.2, seed: 200 },
        ...buildBraidedChainLinks(stem, 19, 3.3, 4.2, 201, 0.04, 0.24),
        ...makeSmoothLeaf({ x: head.x + 12, y: head.y + 68 }, -2.2, 60, 203, 0.16, 0.34),
      ],
      bloomParts: makeTulipParts(head, -0.25, 205, 0.2, 0.44),
    });
  }

  // Tulip 2 (right shoulder)
  {
    const head = { x: heroCenter.x + 104, y: heroCenter.y - 18 };
    const stem = makeStemCurve(head, baseTie, 24);
    blooms.push({
      id: "tulip-right",
      label: "A steady rose tulip",
      center: { x: head.x + 4, y: head.y - 22 },
      radius: 34,
      toneKey: "dustyRose",
      sageParts: [
        { curve: stem, width: 5.0, startAt: 0.06, endAt: 0.26, seed: 210 },
        ...buildBraidedChainLinks(stem, 19, 3.3, 4.2, 211, 0.1, 0.32),
        ...makeSmoothLeaf({ x: head.x - 10, y: head.y + 64 }, -0.84, 56, 212, 0.24, 0.42),
      ],
      bloomParts: makeTulipParts(head, 0.24, 215, 0.28, 0.52),
    });
  }

  // Soft staggered lavender teardrops (no zigzags!)
  const makeLavenderFlorets = (
    base: Point2D,
    tip: Point2D,
    tiers: number,
    seedBase: number,
    start: number,
    end: number
  ): StitchSegment[] => {
    const segs: StitchSegment[] = [];
    const stemDx = tip.x - base.x;
    const stemDy = tip.y - base.y;
    const stemAng = Math.atan2(stemDy, stemDx);
    const span = end - start;

    for (let i = 0; i < tiers; i++) {
      const f = 0.2 + (i / Math.max(1, tiers - 1)) * 0.78;
      const fx = base.x + stemDx * f;
      const fy = base.y + stemDy * f;
      const sizeScale = 1 - f * 0.22;
      const s0 = start + (i / tiers) * span * 0.85;
      const s1 = Math.min(end, s0 + span * 0.26);

      // Pair of small soft oval/teardrop florets hugging each side of the stem
      for (const side of [-1, 1] as const) {
        segs.push({
          curve: buildTeardropArch(
            fx,
            fy,
            stemAng + side * 0.58,
            13 * sizeScale,
            4.5 * sizeScale,
            1.6,
            true
          ),
          width: 4.5,
          startAt: s0,
          endAt: s1,
          seed: seedBase + i * 2 + (side > 0 ? 1 : 0),
        });
      }
    }
    return segs;
  };

  // Lavender sprig 1 (high crown above hero flower)
  {
    const base = { x: heroCenter.x - 16, y: heroCenter.y - 68 };
    const tip = { x: heroCenter.x - 36, y: heroCenter.y - 160 };
    const stem = makeStemCurve(tip, baseTie, -8);
    blooms.push({
      id: "lavender-crown",
      label: "Calm crochet lavender",
      center: { x: (base.x + tip.x) * 0.5, y: (base.y + tip.y) * 0.5 },
      radius: 36,
      toneKey: "softLavender",
      sageParts: [{ curve: stem, width: 4.4, startAt: 0.14, endAt: 0.44, seed: 221 }],
      bloomParts: makeLavenderFlorets(base, tip, 6, 222, 0.38, 0.66),
    });
  }

  // Lavender sprig 2 (outer left whisper)
  {
    const base = { x: heroCenter.x - 118, y: heroCenter.y + 8 };
    const tip = { x: heroCenter.x - 162, y: heroCenter.y - 74 };
    const stem = makeStemCurve(tip, baseTie, -34);
    blooms.push({
      id: "lavender-left",
      label: "Soft lavender sprig",
      center: { x: (base.x + tip.x) * 0.5, y: (base.y + tip.y) * 0.5 },
      radius: 32,
      toneKey: "softLavender",
      sageParts: [{ curve: stem, width: 4.2, startAt: 0.25, endAt: 0.52, seed: 231 }],
      bloomParts: makeLavenderFlorets(base, tip, 5, 232, 0.48, 0.74),
    });
  }

  // Rounded crochet daisy builder (soft elliptical petals radiating from spiral knot)
  const makeDaisyParts = (
    head: Point2D,
    petalRadius: number,
    seedBase: number,
    petalStart: number,
    petalEnd: number
  ): { petals: StitchSegment[]; center: StitchSegment[] } => {
    const nPetals = 9;
    const petalSpan = petalEnd - petalStart;
    const petals: StitchSegment[] = [];
    for (let i = 0; i < nPetals; i++) {
      const a = (i / nPetals) * Math.PI * 2 + 0.16;
      const p0 = petalStart + (i / nPetals) * petalSpan * 0.85;
      const p1 = Math.min(petalEnd, p0 + petalSpan * 0.24);
      petals.push({
        curve: buildTeardropArch(
          head.x + Math.cos(a) * 5,
          head.y + Math.sin(a) * 5,
          a,
          petalRadius,
          4.4,
          1.8,
          false
        ),
        width: 4.5,
        startAt: p0,
        endAt: p1,
        seed: seedBase + i,
      });
    }

    const knotPts: Point2D[] = [];
    for (let k = 0; k <= 14; k++) {
      const a = (k / 14) * Math.PI * 3.4;
      const r = 1.5 + (k / 14) * 7.5;
      knotPts.push({ x: head.x + Math.cos(a) * r, y: head.y + Math.sin(a) * r });
    }
    return {
      petals,
      center: [
        {
          curve: buildPolyline(knotPts, 6),
          width: 5.6,
          startAt: petalEnd - 0.09,
          endAt: Math.min(1, petalEnd + 0.04),
          seed: seedBase + 50,
        },
      ],
    };
  };

  // Daisy 1 (lower-left meadow bloom)
  {
    const head = { x: heroCenter.x - 74, y: heroCenter.y + 62 };
    const stem = makeStemCurve(head, baseTie, -14);
    const d = makeDaisyParts(head, 23, 243, 0.58, 0.84);
    blooms.push({
      id: "daisy-left",
      label: "Sunny stitched daisy",
      center: head,
      radius: 30,
      toneKey: "creamWool",
      sageParts: [
        { curve: stem, width: 4.5, startAt: 0.42, endAt: 0.65, seed: 241 },
        ...makeSmoothLeaf({ x: head.x - 6, y: head.y + 38 }, -2.5, 48, 242, 0.52, 0.72),
      ],
      bloomParts: d.petals,
      centerParts: d.center,
    });
  }

  // Daisy 2 (lower-right bloom)
  {
    const head = { x: heroCenter.x + 74, y: heroCenter.y + 58 };
    const stem = makeStemCurve(head, baseTie, 16);
    const d = makeDaisyParts(head, 22, 263, 0.66, 0.9);
    blooms.push({
      id: "daisy-right",
      label: "Warm cream daisy",
      center: head,
      radius: 28,
      toneKey: "butterYellow",
      sageParts: [
        { curve: stem, width: 4.5, startAt: 0.5, endAt: 0.72, seed: 251 },
        ...makeSmoothLeaf({ x: head.x + 6, y: head.y + 38 }, -0.58, 48, 252, 0.58, 0.78),
      ],
      bloomParts: d.petals,
      centerParts: d.center,
    });
  }

  // Soft fluid ribbon bow gathering all stems neatly
  const bowLoopLeft = buildClosedPolyline(
    [
      baseTie,
      { x: baseTie.x - 18, y: baseTie.y - 16 },
      { x: baseTie.x - 36, y: baseTie.y - 8 },
      { x: baseTie.x - 32, y: baseTie.y + 12 },
      { x: baseTie.x - 14, y: baseTie.y + 8 },
    ],
    8
  );
  const bowLoopRight = buildClosedPolyline(
    [
      baseTie,
      { x: baseTie.x + 18, y: baseTie.y - 16 },
      { x: baseTie.x + 36, y: baseTie.y - 8 },
      { x: baseTie.x + 32, y: baseTie.y + 12 },
      { x: baseTie.x + 14, y: baseTie.y + 8 },
    ],
    8
  );
  const bowTailLeft = buildPolyline(
    [baseTie, { x: baseTie.x - 10, y: baseTie.y + 18 }, { x: baseTie.x - 19, y: baseTie.y + 34 }],
    8
  );
  const bowTailRight = buildPolyline(
    [baseTie, { x: baseTie.x + 10, y: baseTie.y + 18 }, { x: baseTie.x + 21, y: baseTie.y + 36 }],
    8
  );

  return {
    blooms,
    baseStemPoint: baseTie,
    tieRibbon: [
      { curve: bowLoopLeft, width: 5.8, startAt: 0.82, endAt: 0.9, seed: 280 },
      { curve: bowLoopRight, width: 5.8, startAt: 0.86, endAt: 0.94, seed: 281 },
      { curve: bowTailLeft, width: 5.4, startAt: 0.91, endAt: 0.97, seed: 282 },
      { curve: bowTailRight, width: 5.4, startAt: 0.93, endAt: 1.0, seed: 283 },
    ],
  };
}

/**
 * Generates Chapter 6's plush concentric crocheted heart using soft rounded teardrop loops
 * and pillowy double-crochet shell arches around concentric heart rings, plus soft relaxing blanket swirls.
 */
export function buildConcentricCrochetHeart(
  cx: number,
  cy: number,
  scale = 1,
  seed = 601
): {
  rounds: StitchSegment[];
  hugBlanketSwirls: StitchSegment[];
} {
  const rand = seededRandom(seed);
  const rounds: StitchSegment[] = [];

  const heartPoint = (t: number, rScale: number): Point2D => {
    const sx = 16 * Math.pow(Math.sin(t), 3);
    const sy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    return {
      x: cx + sx * rScale * scale,
      y: cy + sy * rScale * scale,
    };
  };

  // Round 0: soft magic heart center coil (0.00 -> 0.14)
  const corePts: Point2D[] = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    const a = u * Math.PI * 3.0;
    const r = (2.5 + u * 8.5) * scale;
    corePts.push({ x: cx + Math.cos(a) * r, y: cy - 4 * scale + Math.sin(a) * r });
  }
  rounds.push({
    curve: buildPolyline(corePts, 7),
    width: 5.8 * scale,
    startAt: 0.0,
    endAt: 0.14,
    seed: seed + 1,
  });

  // Helper to build a full round of smooth rounded crochet U-loops fanning gently around the heart
  const addHeartShellRound = (
    innerScale: number,
    outerLenBase: number,
    stitchCount: number,
    loopBelly: number,
    spread: number,
    width: number,
    startAt: number,
    endAt: number,
    roundSeed: number
  ) => {
    const span = endAt - startAt;
    for (let i = 0; i < stitchCount; i++) {
      const t = (i / stitchCount) * Math.PI * 2;
      const pIn = heartPoint(t, innerScale);
      const pRef = heartPoint(t, innerScale + 1.0);
      const outAng = Math.atan2(pRef.y - pIn.y, pRef.x - pIn.x);
      // Slightly deeper loops around lobes, slightly sleeker at cleft & tip
      const lenMod = outerLenBase * (0.9 + rand() * 0.2);
      const s0 = startAt + (i / stitchCount) * span * 0.9;
      const s1 = Math.min(endAt, s0 + span * 0.18);

      rounds.push({
        curve: buildTeardropArch(pIn.x, pIn.y, outAng, lenMod * scale, loopBelly * scale, spread * scale, false),
        width: width * scale,
        startAt: s0,
        endAt: s1,
        seed: roundSeed + i,
      });
    }
  };

  // Round 1 (12 inner plush U-stitches): 0.12 -> 0.34
  addHeartShellRound(1.2, 23, 12, 7.2, 2.8, 5.4, 0.12, 0.34, seed + 20);

  // Round 2 (18 mid overlapping U-arches): 0.30 -> 0.56
  addHeartShellRound(2.6, 26, 18, 7.8, 3.0, 5.5, 0.3, 0.56, seed + 60);

  // Round 3 (24 outer lush scalloped heart stitches): 0.52 -> 0.80
  addHeartShellRound(4.2, 28, 24, 8.2, 3.2, 5.6, 0.52, 0.8, seed + 100);

  // Smooth braided outer crochet rim hugging the completed heart cleanly (0.76 -> 1.00)
  const rimPts: Point2D[] = [];
  for (let i = 0; i <= 40; i++) {
    rimPts.push(heartPoint((i / 40) * Math.PI * 2, 5.9));
  }
  const rimCurve = buildPolyline(rimPts, 6);
  rounds.push(
    ...buildBraidedChainLinks(rimCurve, 17 * scale, 4.2 * scale, 5.2 * scale, seed + 200, 0.76, 1.0)
  );

  // Graceful sweeping C-curl blanket embraces unfurling softly when holding "Hold for a hug"
  const hugBlanketSwirls: StitchSegment[] = [];
  const swirlAngles = [-2.55, -1.52, -0.5, 0.52, 1.55, 2.58];
  swirlAngles.forEach((ang, i) => {
    const sign = i % 2 === 0 ? 1 : -1;
    const pts: Point2D[] = [];
    const r0 = 104 * scale;
    for (let k = 0; k <= 8; k++) {
      const f = k / 8;
      // Smooth monotonic spiral sweep without sharp reversal bends
      const curA = ang + f * 0.72 * sign;
      const r = r0 + Math.sin(f * Math.PI * 0.65) * 68 * scale;
      pts.push({
        x: cx + Math.cos(curA) * r,
        y: cy + Math.sin(curA) * r * 0.92,
      });
    }
    hugBlanketSwirls.push({
      curve: buildPolyline(pts, 14),
      width: 5.4 * scale,
      startAt: 0,
      endAt: 1,
      seed: seed + 300 + i,
    });
  });

  return { rounds, hugBlanketSwirls };
}

export interface StitchedEnvelopeGeometry {
  center: Point2D;
  width: number;
  height: number;
  bodyBorderLinks: StitchSegment[];
  innerFoldLinks: StitchSegment[];
  flapTrimLinks: StitchSegment[];
  loosePullThread: PolylineCurve;
  buttonKnot: PolylineCurve;
  pullHandleWorldPos: Point2D;
}

/**
 * Generates Chapter 7's stitched handmade linen & dusty-rose envelope
 * with braided teardrop chain seams, spiral wool closure knot, and soft relaxed tail.
 */
export function buildStitchedEnvelope(cx: number, cy: number, w = 206, h = 130): StitchedEnvelopeGeometry {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const y0 = cy - h / 2;
  const y1 = cy + h / 2;

  // Rounded corner rectangle for smooth envelope border braid
  const topSpine = buildPolyline([{ x: x0 + 6, y: y0 }, { x: cx, y: y0 }, { x: x1 - 6, y: y0 }], 8);
  const rightSpine = buildPolyline([{ x: x1, y: y0 + 6 }, { x: x1, y: cy }, { x: x1, y: y1 - 6 }], 8);
  const bottomSpine = buildPolyline([{ x: x1 - 6, y: y1 }, { x: cx, y: y1 }, { x: x0 + 6, y: y1 }], 8);
  const leftSpine = buildPolyline([{ x: x0, y: y1 - 6 }, { x: x0, y: cy }, { x: x0, y: y0 + 6 }], 8);

  const bodyBorderLinks: StitchSegment[] = [
    ...buildBraidedChainLinks(topSpine, 18, 3.8, 4.8, 701, 0, 0.25),
    ...buildBraidedChainLinks(rightSpine, 18, 3.8, 4.8, 702, 0.25, 0.45),
    ...buildBraidedChainLinks(bottomSpine, 18, 3.8, 4.8, 703, 0.45, 0.72),
    ...buildBraidedChainLinks(leftSpine, 18, 3.8, 4.8, 704, 0.72, 1.0),
  ];

  const leftFold = buildPolyline([{ x: x0 + 6, y: y1 - 6 }, { x: cx - 44, y: cy + 28 }, { x: cx - 6, y: cy + 8 }], 8);
  const rightFold = buildPolyline([{ x: x1 - 6, y: y1 - 6 }, { x: cx + 44, y: cy + 28 }, { x: cx + 6, y: cy + 8 }], 8);
  const innerFoldLinks: StitchSegment[] = [
    ...buildBraidedChainLinks(leftFold, 17, 3.2, 4.2, 710, 0, 0.52),
    ...buildBraidedChainLinks(rightFold, 17, 3.2, 4.2, 711, 0.48, 1.0),
  ];

  const flapLeft = buildPolyline([{ x: x0 + 5, y: y0 + 5 }, { x: cx - 48, y: cy - 8 }, { x: cx, y: cy + 16 }], 9);
  const flapRight = buildPolyline([{ x: cx, y: cy + 16 }, { x: cx + 48, y: cy - 8 }, { x: x1 - 5, y: y0 + 5 }], 9);
  const flapTrimLinks: StitchSegment[] = [
    ...buildBraidedChainLinks(flapLeft, 17, 3.4, 4.5, 720, 0, 0.52),
    ...buildBraidedChainLinks(flapRight, 17, 3.4, 4.5, 721, 0.48, 1.0),
  ];

  // Small spiralled wool knot closure at tip of flap
  const knotPts: Point2D[] = [];
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * Math.PI * 3.2;
    const r = 1.8 + (i / 16) * 8.2;
    knotPts.push({ x: cx + Math.cos(a) * r, y: cy + 16 + Math.sin(a) * r });
  }

  // Relaxed S-curved loose tail hanging softly from knot
  const loosePullThread = buildPolyline(
    [
      { x: cx, y: cy + 18 },
      { x: cx - 8, y: cy + 44 },
      { x: cx + 10, y: cy + 72 },
      { x: cx - 6, y: cy + 96 },
      { x: cx + 4, y: cy + 114 },
    ],
    14
  );

  return {
    center: { x: cx, y: cy },
    width: w,
    height: h,
    bodyBorderLinks,
    innerFoldLinks,
    flapTrimLinks,
    buttonKnot: buildPolyline(knotPts, 7),
    loosePullThread,
    pullHandleWorldPos: { x: cx + 4, y: cy + 114 },
  };
}
