import {
  buildBraidedChainLinks,
  buildConcentricCrochetHeart,
  buildCrochetBouquet,
  buildDetailedMagicFlower,
  buildStitchedEnvelope,
  BouquetGeometry,
  MagicFlowerGeometry,
  StitchSegment,
  StitchedEnvelopeGeometry,
} from "./crochetPrimitives";
import {
  buildPolyline,
  clamp01,
  lerp,
  Point2D,
  PolylineCurve,
  smoothstep,
} from "./yarnEngine";

/**
 * Curated Heart Tapestry World Anchors (1600 x 1500 logical coordinate system).
 * Every chapter sits in a deliberate quadrant inside a single unified heart.
 */
export const WORLD_ANCHORS = {
  threadOrigin: { x: 372, y: 1320 },
  flowerCenter: { x: 505, y: 545 },
  bouquetBaseTie: { x: 505, y: 715 },
  bookCenter: { x: 1090, y: 545 },
  comfortHeartCenter: { x: 800, y: 775 },
  envelopeCenter: { x: 800, y: 1040 },
  heartBottomTip: { x: 800, y: 1245 },
  grandHeartCenter: { x: 800, y: 768 },
} as const;

export const TIMELINE = {
  openingEnd: 0.06,
  threadStart: 0.055,
  threadEnd: 0.135,
  flowerStart: 0.13,
  flowerEnd: 0.238,
  bouquetStart: 0.242,
  bouquetEnd: 0.39,
  bridgeToBookStart: 0.388,
  bridgeToBookEnd: 0.45,
  bookStitchStart: 0.445,
  bookStitchEnd: 0.495,
  bookOpenWindowStart: 0.478,
  bookOpenWindowEnd: 0.562,
  trailToHeartStart: 0.555,
  trailToHeartEnd: 0.60,
  heartBuildStart: 0.595,
  heartBuildEnd: 0.675,
  trailToEnvelopeStart: 0.71,
  trailToEnvelopeEnd: 0.755,
  envelopeBuildStart: 0.75,
  envelopeBuildEnd: 0.812,
  grandZoomStart: 0.855,
  grandZoomEnd: 0.945,
  heartOutlineStart: 0.858,
  heartOutlineEnd: 0.955,
} as const;

export interface WorldCameraState {
  worldX: number;
  worldY: number;
  spanW: number;
  spanH: number;
  /** Target normalized viewport Y (0..1) where (worldX, worldY) should project */
  screenCenterYRatio: number;
}

interface CameraKeyframe {
  p: number;
  worldX: number;
  worldY: number;
  spanW: number;
  spanH: number;
  screenCenterYRatio: number;
}

const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  // Ch 2: Emerging yarn rising toward left-lobe hero spot
  { p: 0.0, worldX: 430, worldY: 800, spanW: 410, spanH: 410, screenCenterYRatio: 0.56 },
  { p: 0.07, worldX: 435, worldY: 745, spanW: 400, spanH: 390, screenCenterYRatio: 0.54 },
  { p: 0.125, worldX: 492, worldY: 595, spanW: 365, spanH: 360, screenCenterYRatio: 0.48 },
  // Ch 3: Macro focus on first crochet flower (ample bottom space for text)
  { p: 0.155, worldX: 505, worldY: 545, spanW: 345, spanH: 340, screenCenterYRatio: 0.42 },
  { p: 0.25, worldX: 505, worldY: 545, spanW: 355, spanH: 345, screenCenterYRatio: 0.42 },
  // Ch 4: Ease out slightly to embrace full bouquet (centered in upper 56% of screen)
  { p: 0.30, worldX: 505, worldY: 560, spanW: 440, spanH: 455, screenCenterYRatio: 0.41 },
  { p: 0.40, worldX: 505, worldY: 560, spanW: 445, spanH: 460, screenCenterYRatio: 0.41 },
  // Ch 4 -> 5: Glide across upper bridge to keepsake book
  { p: 0.425, worldX: 800, worldY: 545, spanW: 520, spanH: 460, screenCenterYRatio: 0.47 },
  { p: 0.455, worldX: 1090, worldY: 545, spanW: 440, spanH: 420, screenCenterYRatio: 0.47 },
  { p: 0.56, worldX: 1090, worldY: 545, spanW: 440, spanH: 420, screenCenterYRatio: 0.47 },
  // Ch 5 -> 6: Glide down-left to heart center comfort corner
  { p: 0.60, worldX: 800, worldY: 775, spanW: 365, spanH: 350, screenCenterYRatio: 0.5 },
  { p: 0.715, worldX: 800, worldY: 775, spanW: 365, spanH: 350, screenCenterYRatio: 0.5 },
  // Ch 6 -> 7: Tight framing on handcrafted envelope (keeps Ch6 heart above top copy)
  { p: 0.755, worldX: 800, worldY: 1052, spanW: 350, spanH: 330, screenCenterYRatio: 0.53 },
  { p: 0.855, worldX: 800, worldY: 1052, spanW: 350, spanH: 330, screenCenterYRatio: 0.53 },
  // Final Secret Reveal: Zoom smoothly out to frame entire stitched heart tapestry
  { p: 0.945, worldX: 800, worldY: 775, spanW: 1200, spanH: 1040, screenCenterYRatio: 0.42 },
  { p: 1.0, worldX: 800, worldY: 775, spanW: 1200, spanH: 1040, screenCenterYRatio: 0.42 },
];

export function computeWorldCamera(progress: number): WorldCameraState {
  const p = clamp01(progress);
  for (let i = 1; i < CAMERA_KEYFRAMES.length; i++) {
    const a = CAMERA_KEYFRAMES[i - 1];
    const b = CAMERA_KEYFRAMES[i];
    if (p <= b.p || i === CAMERA_KEYFRAMES.length - 1) {
      const localT = clamp01((p - a.p) / Math.max(0.0001, b.p - a.p));
      const e = localT * localT * (3 - 2 * localT);
      return {
        worldX: lerp(a.worldX, b.worldX, e),
        worldY: lerp(a.worldY, b.worldY, e),
        spanW: lerp(a.spanW, b.spanW, e),
        spanH: lerp(a.spanH, b.spanH, e),
        screenCenterYRatio: lerp(a.screenCenterYRatio, b.screenCenterYRatio, e),
      };
    }
  }
  const last = CAMERA_KEYFRAMES[CAMERA_KEYFRAMES.length - 1];
  return last;
}

export interface CameraProjection {
  scale: number;
  offsetX: number;
  offsetY: number;
  camera: WorldCameraState;
}

export function getCameraProjection(
  progress: number,
  viewportW: number,
  viewportH: number
): CameraProjection {
  const camera = computeWorldCamera(progress);
  const usableW = Math.max(240, viewportW * 0.9);
  // Reserve ~30% vertical margin so top/bottom typography never intersects centered craft
  const usableH = Math.max(240, viewportH * 0.62);
  const scale = Math.min(usableW / camera.spanW, usableH / camera.spanH);

  const screenTargetX = viewportW * 0.5;
  const screenTargetY = viewportH * camera.screenCenterYRatio;

  return {
    scale,
    camera,
    offsetX: screenTargetX - camera.worldX * scale,
    offsetY: screenTargetY - camera.worldY * scale,
  };
}

export function worldToScreen(pt: Point2D, proj: CameraProjection): Point2D {
  return {
    x: pt.x * proj.scale + proj.offsetX,
    y: pt.y * proj.scale + proj.offsetY,
  };
}

export interface TapestryWorldData {
  /** Single unbroken entry thread rising from below viewport, curling up through bouquet bow into hero flower */
  entryUnified: PolylineCurve;
  /** Arc fraction along entryUnified corresponding to the bouquet bow tie knot */
  entryReelStopFrac: number;
  /** Ch 3 five-petal magic crochet flower */
  heroFlower: MagicFlowerGeometry;
  /** Ch 4 bouquet built seamlessly around hero flower */
  bouquet: BouquetGeometry;
  /** Ch 4 -> Ch 5 connecting braided stitch strand */
  bridgeToBook: StitchSegment[];
  /** Ch 5 stitched closed book cover & flower bookmark lines rendered directly on canvas */
  bookCanvasStitches: {
    coverBorder: StitchSegment[];
    spineCords: StitchSegment[];
    bookmarkStem: PolylineCurve;
    bookmarkFlower: MagicFlowerGeometry;
  };
  /** Ch 5 -> Ch 6 yarn descending to comfort heart */
  trailToHeart: PolylineCurve;
  /** Ch 6 concentric comfort heart & hug blanket curls */
  comfortHeart: {
    rounds: StitchSegment[];
    hugBlanketSwirls: StitchSegment[];
  };
  /** Ch 6 -> Ch 7 yarn descending to envelope */
  trailToEnvelope: PolylineCurve;
  /** Ch 7 stitched envelope + loose thread */
  envelope: StitchedEnvelopeGeometry;
  /** Final Reveal continuous braided heart perimeter framing everything */
  grandHeartPerimeter: StitchSegment[];
}

let cachedWorld: TapestryWorldData | null = null;

export function getTapestryWorld(): TapestryWorldData {
  if (cachedWorld) return cachedWorld;

  const fc = WORLD_ANCHORS.flowerCenter;
  const tie = WORLD_ANCHORS.bouquetBaseTie;
  const bk = WORLD_ANCHORS.bookCenter;
  const ch = WORLD_ANCHORS.comfortHeartCenter;
  const env = WORLD_ANCHORS.envelopeCenter;

  // Single continuous C1 spline from offscreen bottom -> soft curl -> bouquet tie -> hero flower center
  const entryUnified = buildPolyline(
    [
      WORLD_ANCHORS.threadOrigin,
      { x: 392, y: 1120 },
      { x: 416, y: 940 },
      { x: 446, y: 816 },
      { x: 468, y: 766 },
      { x: 444, y: 742 },
      { x: 428, y: 764 },
      { x: 458, y: 768 },
      tie,
      { x: 505, y: 632 },
      fc,
    ],
    14
  );

  // Locate arc-length fraction closest to bouquetBaseTie so tail reels cleanly into the knot (never fades away)
  let bestIdx = 0;
  let bestDist = Infinity;
  entryUnified.points.forEach((pt, idx) => {
    const d = Math.hypot(pt.x - tie.x, pt.y - tie.y);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = idx;
    }
  });
  const entryReelStopFrac =
    entryUnified.cumLengths[bestIdx] / Math.max(1, entryUnified.totalLength);

  const heroFlower = buildDetailedMagicFlower(fc.x, fc.y, 1.0, 101);
  const bouquet = buildCrochetBouquet(fc, tie);

  // Ch 4 -> Ch 5: Graceful flowing wool bridge curving gently into keepsake book
  const bridgeRaw = buildPolyline(
    [
      { x: fc.x + 88, y: fc.y - 4 },
      { x: 675, y: 506 },
      { x: 750, y: 550 },
      { x: 805, y: 566 },
      { x: 875, y: 540 },
      { x: 965, y: 516 },
      { x: bk.x - 98, y: bk.y },
    ],
    14
  );
  const bridgeToBook = buildBraidedChainLinks(bridgeRaw, 20, 4.0, 5.0, 405, 0, 1);

  // Ch 5: Book perimeter braided border & curved binding loops
  const bw = 196;
  const bh = 138;
  const xL = bk.x - bw / 2;
  const xR = bk.x + bw / 2;
  const yT = bk.y - bh / 2;
  const yB = bk.y + bh / 2;
  const coverBorder: StitchSegment[] = [
    ...buildBraidedChainLinks(buildPolyline([{ x: xL + 8, y: yT }, { x: bk.x, y: yT }, { x: xR - 8, y: yT }], 8), 18, 3.8, 4.6, 501, 0, 0.25),
    ...buildBraidedChainLinks(buildPolyline([{ x: xR, y: yT + 8 }, { x: xR, y: bk.y }, { x: xR, y: yB - 8 }], 8), 18, 3.8, 4.6, 502, 0.25, 0.45),
    ...buildBraidedChainLinks(buildPolyline([{ x: xR - 8, y: yB }, { x: bk.x, y: yB }, { x: xL + 8, y: yB }], 8), 18, 3.8, 4.6, 503, 0.45, 0.72),
    ...buildBraidedChainLinks(buildPolyline([{ x: xL, y: yB - 8 }, { x: xL, y: bk.y }, { x: xL, y: yT + 8 }], 8), 18, 3.8, 4.6, 504, 0.72, 1.0),
  ];

  const spineCords: StitchSegment[] = [0.22, 0.42, 0.62, 0.8].map((f, idx) => {
    const sy = bk.y - bh / 2 + bh * f;
    return {
      curve: buildPolyline(
        [
          { x: xL - 10, y: sy - 2 },
          { x: xL + 2, y: sy + 3 },
          { x: xL + 12, y: sy - 1 },
        ],
        8
      ),
      width: 5.0,
      startAt: 0.4 + idx * 0.12,
      endAt: 0.65 + idx * 0.1,
      seed: 510 + idx,
    };
  });

  const bookmarkOrigin = { x: bk.x + 36, y: bk.y - bh / 2 - 10 };
  const bookmarkTailEnd = { x: bk.x + 48, y: bk.y + bh / 2 + 24 };
  const bookmarkStem = buildPolyline(
    [
      bookmarkOrigin,
      { x: bk.x + 38, y: bk.y },
      { x: bk.x + 43, y: bk.y + bh / 2 + 8 },
      bookmarkTailEnd,
    ],
    10
  );
  const bookmarkFlower = buildDetailedMagicFlower(bk.x + 36, bk.y - bh / 2 - 22, 0.34, 555);

  // Ch 5 -> Ch 6: Smooth descent directly from the pink crocheted book bottom-right border into comfort heart
  const trailToHeart = buildPolyline(
    [
      { x: bk.x + 48, y: bk.y + bh / 2 },
      { x: 1110, y: 688 },
      { x: 975, y: 742 },
      { x: 882, y: 758 },
      { x: ch.x, y: ch.y - 6 },
    ],
    14
  );

  const comfortHeart = buildConcentricCrochetHeart(ch.x, ch.y, 1.0, 601);

  // Ch 6 -> Ch 7: Smooth descent cleanly from comfort heart bottom tip into stitched envelope top border
  const trailToEnvelope = buildPolyline(
    [
      { x: ch.x, y: ch.y + 92 },
      { x: ch.x - 14, y: 912 },
      { x: env.x, y: env.y - 65 },
    ],
    12
  );

  const envelope = buildStitchedEnvelope(env.x, env.y, 206, 130);

  // Final Secret Reveal: Continuous braided heart perimeter linking left bouquet & right book down to envelope tail
  const heartCurvePoints: Point2D[] = [];
  const totalPerimeterSamples = 72;
  for (let i = 0; i <= totalPerimeterSamples; i++) {
    const u = i / totalPerimeterSamples;
    const t = Math.PI + u * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    heartCurvePoints.push({
      x: 800 + hx * 33.4,
      y: 726 + hy * 30.6,
    });
  }
  const grandHeartPerimeter = buildBraidedChainLinks(
    buildPolyline(heartCurvePoints, 4),
    23,
    4.6,
    5.4,
    901,
    0,
    1
  );

  cachedWorld = {
    entryUnified,
    entryReelStopFrac,
    heroFlower,
    bouquet,
    bridgeToBook,
    bookCanvasStitches: {
      coverBorder,
      spineCords,
      bookmarkStem,
      bookmarkFlower,
    },
    trailToHeart,
    comfortHeart,
    trailToEnvelope,
    envelope,
    grandHeartPerimeter,
  };
  return cachedWorld;
}

/** Helper to compute normalized progress within [start, end] */
export function segProgress(p: number, start: number, end: number): number {
  if (end <= start) return p >= end ? 1 : 0;
  return clamp01((p - start) / (end - start));
}

export function bandOpacity(
  p: number,
  fadeInStart: number,
  fadeInEnd: number,
  fadeOutStart: number,
  fadeOutEnd: number
): number {
  if (p <= fadeInStart || p >= fadeOutEnd) return 0;
  if (p < fadeInEnd) return smoothstep(fadeInStart, fadeInEnd, p);
  if (p > fadeOutStart) return 1 - smoothstep(fadeOutStart, fadeOutEnd, p);
  return 1;
}
