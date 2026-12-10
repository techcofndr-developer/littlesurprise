import * as THREE from "three";

/** Deterministic handmade imperfection noise in [-1, 1] */
export function stitchJitter(seed: number): number {
  const x = Math.sin(seed * 91.3458) * 47453.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

/**
 * Generates a continuous CatmullRomCurve3 representing real interlocking
 * crochet chain stitches (each stitch forms an oval loop dipping over the previous).
 */
export function createChainStitchCurve(
  points: THREE.Vector3[],
  loopHeight = 0.032,
  loopWidth = 0.024,
  seedOffset = 0
): THREE.CatmullRomCurve3 {
  const pathPoints: THREE.Vector3[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length() || 0.001;
    dir.normalize();

    const side = new THREE.Vector3().crossVectors(up, dir).normalize();
    if (side.lengthSq() < 0.001) side.set(1, 0, 0);

    const j1 = stitchJitter(i * 3.1 + seedOffset) * 0.004;
    const j2 = stitchJitter(i * 7.7 + seedOffset) * 0.004;

    const mid = a.clone().lerp(b, 0.45);
    const back = a.clone().lerp(b, 0.25);
    const front = a.clone().lerp(b, 0.78);

    pathPoints.push(a.clone());
    pathPoints.push(
      back
        .clone()
        .addScaledVector(side, loopWidth + j1)
        .addScaledVector(up, loopHeight * 0.65)
    );
    pathPoints.push(
      mid
        .clone()
        .addScaledVector(up, loopHeight * (1.05 + j2 * 4))
    );
    pathPoints.push(
      front
        .clone()
        .addScaledVector(side, -(loopWidth + j2))
        .addScaledVector(up, loopHeight * 0.55)
    );
    if (len > 0.05) {
      pathPoints.push(b.clone().addScaledVector(up, loopHeight * 0.12));
    }
  }
  pathPoints.push(points[points.length - 1].clone());

  return new THREE.CatmullRomCurve3(pathPoints, false, "catmullrom", 0.35);
}

/**
 * Creates a spiralling crochet magic ring + concentric single crochet rounds.
 */
export function createMagicRingCurve(
  center: THREE.Vector3,
  rounds: number,
  ringSpacing: number,
  stitchesPerRoundBase = 8,
  liftPerRound = 0,
  seedOffset = 0
): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const totalStitches = rounds * stitchesPerRoundBase;

  // Inner magic circle wrap
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI * 2.1;
    const r = ringSpacing * 0.35 * (0.65 + 0.35 * (i / 10));
    pts.push(
      new THREE.Vector3(
        center.x + Math.cos(a) * r,
        center.y + 0.012,
        center.z + Math.sin(a) * r
      )
    );
  }

  for (let s = 0; s < totalStitches; s++) {
    const t = s / totalStitches;
    const roundFloat = t * rounds;
    const roundIndex = Math.floor(roundFloat);
    const radius = ringSpacing * (0.6 + roundFloat * 0.95);
    const countInRound = stitchesPerRoundBase + roundIndex * 4;
    const angle = (s / countInRound) * Math.PI * 2 * (1 + roundIndex * 0.15);

    const jR = stitchJitter(s * 5.3 + seedOffset) * ringSpacing * 0.07;
    const jY = stitchJitter(s * 9.1 + seedOffset) * 0.005;
    const yBase = center.y + roundFloat * liftPerRound;

    const r1 = radius + jR;
    const r2 = radius + ringSpacing * 0.34 + jR;

    // Single crochet V-post: dip in -> loop out -> top lock
    pts.push(
      new THREE.Vector3(
        center.x + Math.cos(angle) * r1,
        yBase + 0.008 + jY,
        center.z + Math.sin(angle) * r1
      )
    );
    pts.push(
      new THREE.Vector3(
        center.x + Math.cos(angle + 0.09) * r2,
        yBase + 0.028 + jY,
        center.z + Math.sin(angle + 0.09) * r2
      )
    );
    pts.push(
      new THREE.Vector3(
        center.x + Math.cos(angle + 0.19) * r1,
        yBase + 0.015 + jY,
        center.z + Math.sin(angle + 0.19) * r1
      )
    );
  }

  return new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.3);
}

/**
 * Creates a single parametric crochet V-stitch geometry for high-efficiency InstancedMesh
 * rounds (amigurumi, blankets, tapestry weave).
 */
export function createSingleCrochetStitchGeometry(
  width = 0.045,
  height = 0.036,
  yarnRadius = 0.011,
  tubularSegments = 12,
  radialSegments = 5
): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-width * 0.55, 0, 0.005),
    new THREE.Vector3(-width * 0.25, height * 0.85, yarnRadius * 0.8),
    new THREE.Vector3(0, height * 0.48, -yarnRadius * 0.55),
    new THREE.Vector3(width * 0.25, height * 0.85, yarnRadius * 0.8),
    new THREE.Vector3(width * 0.55, 0, 0.005),
  ]);
  return new THREE.TubeGeometry(curve, tubularSegments, yarnRadius, radialSegments, false);
}

/**
 * Generates a crochet petal curve made of 3 interlocking concentric ribs
 * that folds upward seamlessly from flat (fold = 0) to 3D cupped petal (fold = 1).
 */
export function createCrochetPetalCurve(
  angle: number,
  innerRadius: number,
  petalLength: number,
  petalWidth: number,
  foldAmount: number,
  cupHeight = 0.16,
  seed = 0
): THREE.CatmullRomCurve3 {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const perpX = -sin;
  const perpZ = cos;

  const toWorld = (radial: number, lateral: number, lift: number) => {
    const foldAngle = foldAmount * 1.12 * Math.min(1, radial / Math.max(0.01, petalLength));
    const rProj = innerRadius + radial * Math.cos(foldAngle);
    const yProj =
      radial * Math.sin(foldAngle) +
      lift * (1 + foldAmount * 0.35) +
      Math.sin((radial / petalLength) * Math.PI) * cupHeight * foldAmount;

    const jitter = stitchJitter(seed + radial * 19 + lateral * 23) * 0.004;
    return new THREE.Vector3(
      cos * rProj + perpX * (lateral + jitter),
      yProj + Math.abs(jitter) * 0.5,
      sin * rProj + perpZ * (lateral + jitter)
    );
  };

  // Crochet petal: inner chain -> outer double crochet arch -> picot tip -> return rib
  const pts: THREE.Vector3[] = [
    toWorld(0.0, -petalWidth * 0.28, 0.01),
    toWorld(petalLength * 0.32, -petalWidth * 0.45, 0.018),
    toWorld(petalLength * 0.68, -petalWidth * 0.48, 0.022),
    toWorld(petalLength * 0.94, -petalWidth * 0.22, 0.026),
    toWorld(petalLength * 1.04, 0.0, 0.03),
    toWorld(petalLength * 0.94, petalWidth * 0.22, 0.026),
    toWorld(petalLength * 0.68, petalWidth * 0.48, 0.022),
    toWorld(petalLength * 0.32, petalWidth * 0.45, 0.018),
    toWorld(0.04, petalWidth * 0.24, 0.012),
    // Inner crochet vein stitches
    toWorld(petalLength * 0.38, petalWidth * 0.12, 0.026),
    toWorld(petalLength * 0.72, 0.0, 0.032),
    toWorld(petalLength * 0.38, -petalWidth * 0.12, 0.026),
    toWorld(0.02, 0.0, 0.01),
  ];

  return new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.4);
}

/**
 * Sets progressive drawRange on a TubeGeometry so stitches construct strictly
 * along the yarn curve length rather than scaling or fading in.
 */
export function applyTubeProgress(
  geometry: THREE.TubeGeometry,
  progress: number
): void {
  const p = Math.max(0, Math.min(1, progress));
  const { tubularSegments, radialSegments } = geometry.parameters;
  const activeSegments = Math.floor(p * tubularSegments);
  const count = activeSegments * radialSegments * 6;
  geometry.setDrawRange(0, count);
}

/**
 * Classic parametric heart silhouette mapped onto the XZ tapestry plane.
 * Pointed tip points toward +Z (bottom of the heart when viewed from camera).
 */
export function sampleHeartXZ(t: number, scale = 0.56): THREE.Vector3 {
  const sinT = Math.sin(t);
  const cosT = Math.cos(t);
  const x = 16 * sinT * sinT * sinT;
  const z = -(
    13 * cosT -
    5 * Math.cos(2 * t) -
    2 * Math.cos(3 * t) -
    Math.cos(4 * t)
  );
  return new THREE.Vector3(x * scale * 0.52, 0, z * scale * 0.52);
}

/**
 * Smooth infinity symbol (lemniscate of Bernoulli) on XZ plane.
 */
export function createInfinityCurve(
  center: THREE.Vector3,
  width = 0.55
): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const denom = 1 + Math.sin(t) * Math.sin(t);
    const x = (width * Math.cos(t)) / denom;
    const z = (width * Math.sin(t) * Math.cos(t)) / denom;
    pts.push(new THREE.Vector3(center.x + x, center.y + 0.015, center.z + z));
  }
  return new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
}
