export interface Point2D {
  x: number;
  y: number;
}

export interface PolylineCurve {
  points: Point2D[];
  cumLengths: number[];
  totalLength: number;
}

export interface YarnTone {
  base: string;
  light: string;
  dark: string;
  sheen: string;
}

export const YARN_TONES = {
  dustyRose: {
    base: "#B98294",
    light: "#D7ADBA",
    dark: "#946172",
    sheen: "#ECD2DA",
  },
  dustyRoseSoft: {
    base: "#C895A5",
    light: "#E3BECA",
    dark: "#9F6C7D",
    sheen: "#F2DCE3",
  },
  sageGreen: {
    base: "#A8B69A",
    light: "#C5D0BA",
    dark: "#7C8C6E",
    sheen: "#DCE4D4",
  },
  softLavender: {
    base: "#C7B7D8",
    light: "#DFD4EB",
    dark: "#9B89AF",
    sheen: "#EFE9F6",
  },
  butterYellow: {
    base: "#E8D6A1",
    light: "#F4E8C4",
    dark: "#C1AA6D",
    sheen: "#FAF3DC",
  },
  creamWool: {
    base: "#EDE5D8",
    light: "#F9F4EC",
    dark: "#C9BCA8",
    sheen: "#FFFDF9",
  },
  deepPlum: {
    base: "#5E3B4B",
    light: "#7E5668",
    dark: "#402632",
    sheen: "#9A7284",
  },
} as const satisfies Record<string, YarnTone>;

/** Deterministic PRNG [0, 1) so organic wool variation stays 100% stable across frames */
export function seededRandom(seed: number): () => number {
  let a = Math.floor(seed * 2654435761) >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Evaluates a single segment between p1 and p2 using Barry-Goldman centripetal Catmull-Rom (alpha = 0.5).
 * Centripetal parameterization guarantees C1 tangent continuity with zero loops, cusps, or overshoot.
 */
function evalCentripetalSegment(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  u: number
): Point2D {
  const alpha = 0.5;
  const distPow = (a: Point2D, b: Point2D) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    return Math.max(0.001, Math.pow(d, alpha));
  };

  const t0 = 0;
  const t1 = t0 + distPow(p0, p1);
  const t2 = t1 + distPow(p1, p2);
  const t3 = t2 + distPow(p2, p3);
  const t = lerp(t1, t2, clamp01(u));

  const interp = (a: Point2D, b: Point2D, ta: number, tb: number): Point2D => {
    const denom = Math.max(0.0001, tb - ta);
    const w0 = (tb - t) / denom;
    const w1 = (t - ta) / denom;
    return { x: a.x * w0 + b.x * w1, y: a.y * w0 + b.y * w1 };
  };

  const A1 = interp(p0, p1, t0, t1);
  const A2 = interp(p1, p2, t1, t2);
  const A3 = interp(p2, p3, t2, t3);

  const B1 = interp(A1, A2, t0, t2);
  const B2 = interp(A2, A3, t1, t3);

  return interp(B1, B2, t1, t2);
}

/** Build a smooth C1 centripetal Catmull-Rom polyline with precomputed cumulative arc lengths */
export function buildPolyline(controlPoints: Point2D[], samplesPerSpan = 12): PolylineCurve {
  if (controlPoints.length < 2) {
    return { points: [...controlPoints], cumLengths: [0], totalLength: 0 };
  }

  // Deduplicate ultra-close points so tangent estimates stay smooth
  const clean: Point2D[] = [controlPoints[0]];
  for (let i = 1; i < controlPoints.length; i++) {
    const prev = clean[clean.length - 1];
    if (Math.hypot(controlPoints[i].x - prev.x, controlPoints[i].y - prev.y) > 0.25) {
      clean.push(controlPoints[i]);
    }
  }
  if (clean.length < 2) {
    return { points: [...controlPoints], cumLengths: [0], totalLength: 0 };
  }

  const sampled: Point2D[] = [];
  const n = clean.length;

  // Reflected phantom endpoints keep entry/exit tangents completely natural
  const first = clean[0];
  const second = clean[1];
  const preStart = { x: first.x * 2 - second.x, y: first.y * 2 - second.y };
  const last = clean[n - 1];
  const beforeLast = clean[n - 2];
  const postEnd = { x: last.x * 2 - beforeLast.x, y: last.y * 2 - beforeLast.y };

  for (let i = 0; i < n - 1; i++) {
    const p0 = i === 0 ? preStart : clean[i - 1];
    const p1 = clean[i];
    const p2 = clean[i + 1];
    const p3 = i === n - 2 ? postEnd : clean[i + 2];

    for (let s = 0; s < samplesPerSpan; s++) {
      sampled.push(evalCentripetalSegment(p0, p1, p2, p3, s / samplesPerSpan));
    }
  }
  sampled.push({ ...last });

  const cumLengths: number[] = [0];
  let total = 0;
  for (let i = 1; i < sampled.length; i++) {
    const dx = sampled[i].x - sampled[i - 1].x;
    const dy = sampled[i].y - sampled[i - 1].y;
    total += Math.hypot(dx, dy);
    cumLengths.push(total);
  }

  return { points: sampled, cumLengths, totalLength: total };
}

/** Build a smooth closed centripetal spline ring (seamlessly C1 across closure) */
export function buildClosedPolyline(controlPoints: Point2D[], samplesPerSpan = 10): PolylineCurve {
  const n = controlPoints.length;
  if (n < 3) return buildPolyline(controlPoints, samplesPerSpan);

  const sampled: Point2D[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = controlPoints[(i - 1 + n) % n];
    const p1 = controlPoints[i];
    const p2 = controlPoints[(i + 1) % n];
    const p3 = controlPoints[(i + 2) % n];
    for (let s = 0; s < samplesPerSpan; s++) {
      sampled.push(evalCentripetalSegment(p0, p1, p2, p3, s / samplesPerSpan));
    }
  }
  sampled.push({ ...sampled[0] });

  const cumLengths: number[] = [0];
  let total = 0;
  for (let i = 1; i < sampled.length; i++) {
    total += Math.hypot(sampled[i].x - sampled[i - 1].x, sampled[i].y - sampled[i - 1].y);
    cumLengths.push(total);
  }
  return { points: sampled, cumLengths, totalLength: total };
}

/** Precompute cumulative lengths directly from dense vertices */
export function buildLinearPolyline(points: Point2D[]): PolylineCurve {
  const cumLengths: number[] = [0];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    cumLengths.push(total);
  }
  return { points, cumLengths, totalLength: total };
}

/** Return exact arc-length truncated point slice + tip position/tangent for [startProgress, progress] */
export function slicePolyline(
  curve: PolylineCurve,
  progress: number,
  startProgress = 0
): { pts: Point2D[]; tip: Point2D; angle: number } | null {
  const s = clamp01(startProgress);
  const e = clamp01(progress);
  if (curve.points.length < 2 || curve.totalLength <= 0.001 || e - s <= 0.001) {
    return null;
  }
  const startLen = curve.totalLength * s;
  const targetLen = curve.totalLength * e;
  const pts: Point2D[] = [];
  let tip: Point2D = curve.points[curve.points.length - 1];
  let angle = 0;

  for (let i = 1; i < curve.points.length; i++) {
    const prevLen = curve.cumLengths[i - 1];
    const currLen = curve.cumLengths[i];
    if (currLen <= startLen) continue;

    const a = curve.points[i - 1];
    const b = curve.points[i];
    const span = Math.max(0.0001, currLen - prevLen);

    // Add interpolated entry point if starting mid-segment
    if (pts.length === 0) {
      if (startLen > prevLen) {
        const f0 = clamp01((startLen - prevLen) / span);
        pts.push({ x: lerp(a.x, b.x, f0), y: lerp(a.y, b.y, f0) });
      } else {
        pts.push(a);
      }
    }

    if (currLen <= targetLen) {
      pts.push(b);
      tip = b;
      angle = Math.atan2(b.y - a.y, b.x - a.x);
    } else {
      const f1 = clamp01((targetLen - prevLen) / span);
      tip = { x: lerp(a.x, b.x, f1), y: lerp(a.y, b.y, f1) };
      pts.push(tip);
      angle = Math.atan2(b.y - a.y, b.x - a.x);
      return { pts, tip, angle };
    }
  }

  return pts.length >= 2 ? { pts, tip, angle } : null;
}

export interface DrawYarnOptions {
  /** World-space strand diameter */
  width: number;
  tone: YarnTone;
  /** Visible start fraction [0, 1] for trailing thread pull-in */
  startProgress?: number;
  /** Visible construction progress [0, 1] */
  progress?: number;
  /** Opacity multiplier [0, 1] */
  alpha?: number;
  /** Current world-to-screen zoom factor for LOD & fuzz detail */
  cameraScale?: number;
  /** Seed for wispy wool fibre filaments */
  seed?: number;
  /** Render wispy micro-fibres & soft halo */
  showFuzz?: boolean;
  /** Render diffused contact shadow under strand */
  showShadow?: boolean;
  /** Highlight multiplier when interactive item is touched/active */
  glow?: number;
}

/**
 * Renders a soft, rounded, organically fluid wool yarn strand on Canvas2D.
 * Cleanly separates smooth C1 centerline geometry from internal fibre texture:
 * 1) Diffused lower-left studio contact shadow
 * 2) Subtle brushed-wool outer aura & delicate sparse wisps
 * 3) Rounded underside depth + warm velvety core cylinder
 * 4) Confined internal 2-ply twist arcs (never jutting sharp teeth past the strand edge)
 * 5) Soft upper-right sunlit wool sheen filament
 */
export function drawTactileYarnCurve(
  ctx: CanvasRenderingContext2D,
  curve: PolylineCurve,
  opts: DrawYarnOptions
): { tip: Point2D; angle: number } | null {
  const progress = opts.progress ?? 1;
  const startProgress = opts.startProgress ?? 0;
  const alpha = opts.alpha ?? 1;
  if (alpha <= 0.004 || progress - startProgress <= 0.001) return null;

  const sliced = slicePolyline(curve, progress, startProgress);
  if (!sliced || sliced.pts.length < 2) return null;

  const { pts, tip, angle } = sliced;
  const w = opts.width;
  const camScale = opts.cameraScale ?? 1;
  const screenW = w * camScale;
  const { tone, glow = 0 } = opts;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const tracePath = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
  };

  // 1. Soft diffused lower-left contact shadow (studio window light from top-right)
  if (opts.showShadow !== false) {
    ctx.save();
    ctx.translate(-w * 0.2, w * 0.36);
    ctx.globalAlpha = alpha * 0.12;
    ctx.strokeStyle = "#6B554B";
    ctx.lineWidth = w * 1.24;
    tracePath();
    ctx.stroke();
    ctx.globalAlpha = alpha * 0.14;
    ctx.lineWidth = w * 0.96;
    tracePath();
    ctx.stroke();
    ctx.restore();
  }

  // Optional warm halo when interactive element is touched
  if (glow > 0.02) {
    ctx.save();
    ctx.globalAlpha = alpha * glow * 0.34;
    ctx.strokeStyle = tone.sheen;
    ctx.lineWidth = w * 1.65;
    tracePath();
    ctx.stroke();
    ctx.restore();
  }

  // 2. Soft brushed-wool edge halo (replaces hard vector silhouette with soft textile perimeter)
  if (opts.showFuzz !== false) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.14;
    ctx.strokeStyle = tone.base;
    ctx.lineWidth = w * 1.22;
    tracePath();
    ctx.stroke();
    ctx.restore();
  }

  // 3. Soft underside shading (gentle dimensional depth inside cylindrical tube)
  ctx.save();
  ctx.translate(-w * 0.06, w * 0.11);
  ctx.globalAlpha = alpha * 0.86;
  ctx.strokeStyle = tone.dark;
  ctx.lineWidth = w * 0.95;
  tracePath();
  ctx.stroke();
  ctx.restore();

  // 4. Rounded velvet wool core body
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = tone.base;
  ctx.lineWidth = w * 0.94;
  tracePath();
  ctx.stroke();

  // 5. Internal curved S-ply twist strands (confined strictly INSIDE +/-0.28w so edges remain pure!)
  if (screenW >= 2.6) {
    const plySpacing = Math.max(3.0, w * 0.85);
    const innerSpan = w * 0.27; // strictly inside core radius 0.47w -> zero edge serration
    const passDefs = [
      { offset: 0, color: tone.dark, opacity: alpha * 0.22, lw: Math.max(0.65, w * 0.16), shiftY: 0.04 * w },
      { offset: plySpacing * 0.48, color: glow > 0.2 ? tone.sheen : tone.light, opacity: alpha * (0.46 + glow * 0.22), lw: Math.max(0.65, w * 0.2), shiftY: -0.07 * w },
    ];

    for (const pass of passDefs) {
      let distSince = pass.offset;
      ctx.beginPath();
      ctx.strokeStyle = pass.color;
      ctx.globalAlpha = pass.opacity;
      ctx.lineWidth = pass.lw;

      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const segLen = Math.hypot(b.x - a.x, b.y - a.y);
        if (segLen < 0.01) continue;
        const tx = (b.x - a.x) / segLen;
        const ty = (b.y - a.y) / segLen;
        const nx = -ty;
        const ny = tx;
        // Soft curved S-ply angle inside the yarn barrel
        const gx = tx * 0.72 + nx * 0.69;
        const gy = ty * 0.72 + ny * 0.69;

        let cursor = plySpacing - distSince;
        while (cursor <= segLen) {
          const f = cursor / segLen;
          const px = a.x + (b.x - a.x) * f + w * 0.04;
          const py = a.y + (b.y - a.y) * f + pass.shiftY;
          const p0x = px - gx * innerSpan;
          const p0y = py - gy * innerSpan;
          const p2x = px + gx * innerSpan;
          const p2y = py + gy * innerSpan;
          // Gentle quadratic bow so each twist strand curves softly around the cylinder
          const ctrlX = px + tx * (innerSpan * 0.28);
          const ctrlY = py + ty * (innerSpan * 0.28);
          ctx.moveTo(p0x, p0y);
          ctx.quadraticCurveTo(ctrlX, ctrlY, p2x, p2y);
          cursor += plySpacing;
        }
        distSince = segLen - (cursor - plySpacing);
        if (distSince < 0) distSince += plySpacing;
      }
      ctx.stroke();
    }
  }

  // 6. Soft upper-right wool crown sheen
  ctx.save();
  ctx.translate(w * 0.07, -w * 0.14);
  ctx.globalAlpha = alpha * (0.3 + glow * 0.22);
  ctx.strokeStyle = tone.sheen;
  ctx.lineWidth = w * 0.28;
  tracePath();
  ctx.stroke();
  ctx.restore();

  // 7. Delicate, sparse tangential micro-fibres at intimate zoom (never spiky!)
  if (opts.showFuzz !== false && screenW >= 5.0) {
    const rand = seededRandom(opts.seed ?? 17);
    const step = Math.max(4, Math.floor(pts.length / 18));
    ctx.beginPath();
    ctx.strokeStyle = tone.light;
    ctx.globalAlpha = alpha * 0.24;
    ctx.lineWidth = Math.max(0.4, w * 0.065);
    for (let i = 3; i < pts.length - 2; i += step) {
      const a = pts[i - 1];
      const b = pts[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const tx = (b.x - a.x) / len;
      const ty = (b.y - a.y) / len;
      const nx = -ty;
      const ny = tx;
      const side = rand() > 0.5 ? 1 : -1;
      const reachAlong = w * (0.65 + rand() * 0.5);
      const reachOut = w * (0.48 + rand() * 0.18);
      const sx = b.x + nx * side * (w * 0.4);
      const sy = b.y + ny * side * (w * 0.4);
      const cx = sx + tx * (reachAlong * 0.45) + nx * side * (reachOut * 0.35);
      const cy = sy + ty * (reachAlong * 0.45) + ny * side * (reachOut * 0.35);
      const ex = sx + tx * reachAlong + nx * side * (reachOut * 0.22);
      const ey = sy + ty * reachAlong + ny * side * (reachOut * 0.22);
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
    }
    ctx.stroke();
  }

  ctx.restore();
  return { tip, angle };
}
