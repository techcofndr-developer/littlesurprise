import * as THREE from "three";
import { PALETTE, SCENE_ANCHORS, clamp01, smoothstep } from "./experienceConfig";

export type HookMode = "idle" | "crocheting" | "boyfriend" | "resting";

export interface MasterStitchRuntime {
  progress: number;
  rawProgress: number;
  velocity: number;
  activeStitchPos: THREE.Vector3;
  activeStitchTangent: THREE.Vector3;
  yarnSupplyPos: THREE.Vector3;
  activeYarnColor: string;
  hookMode: HookMode;
  hookWorldPos: THREE.Vector3;
  hookWorldQuat: THREE.Quaternion;
  hugBurstTime: number;
  letterOpen: boolean;
}

export function createInitialRuntime(): MasterStitchRuntime {
  return {
    progress: 0,
    rawProgress: 0,
    velocity: 0,
    activeStitchPos: new THREE.Vector3(-5.05, 0.08, -2.75),
    activeStitchTangent: new THREE.Vector3(1, 0, 0.3),
    yarnSupplyPos: new THREE.Vector3(...SCENE_ANCHORS.opening).add(new THREE.Vector3(0, 0.24, 0)),
    activeYarnColor: PALETTE.dustyRose,
    hookMode: "idle",
    hookWorldPos: new THREE.Vector3(-5.1, 0.12, -2.7),
    hookWorldQuat: new THREE.Quaternion(),
    hugBurstTime: -10,
    letterOpen: false,
  };
}

interface CamKeyframe {
  p: number;
  pos: [number, number, number];
  look: [number, number, number];
  fov: number;
}

const CAMERA_KEYFRAMES: CamKeyframe[] = [
  // Act 1: Ultra-close macro on dusty-pink yarn ball, wooden hook & loose strand
  { p: 0.0, pos: [-4.72, 0.56, -2.28], look: [-5.32, 0.22, -3.02], fov: 36 },
  { p: 0.065, pos: [-4.58, 0.66, -2.05], look: [-5.15, 0.2, -2.85], fov: 37 },

  // Act 2: Orbit around first flower magic ring -> 3D fold -> bouquet
  { p: 0.10, pos: [-3.35, 0.85, -1.25], look: [-4.2, 0.14, -2.0], fov: 38 },
  { p: 0.145, pos: [-3.15, 0.78, -1.05], look: [-4.2, 0.34, -2.0], fov: 38 },
  { p: 0.20, pos: [-2.85, 1.05, -0.55], look: [-4.2, 0.42, -2.0], fov: 40 },
  { p: 0.25, pos: [-2.65, 1.15, -0.35], look: [-4.2, 0.45, -2.0], fov: 40 },

  // Act 3: Follow the impossible thread across empty studio into the Crochet Book
  { p: 0.275, pos: [0.3, 1.05, -0.6], look: [0.2, 0.12, -2.15], fov: 42 },
  { p: 0.315, pos: [4.5, 1.35, -0.45], look: [4.5, 0.28, -2.3], fov: 38 },
  { p: 0.37, pos: [4.5, 1.28, -0.68], look: [4.5, 0.48, -2.3], fov: 36 },
  { p: 0.43, pos: [4.62, 1.22, -0.62], look: [4.5, 0.44, -2.22], fov: 37 },

  // Act 4: Thread escapes to Amigurumi "Us"
  { p: 0.455, pos: [4.5, 1.15, 1.15], look: [4.1, 0.22, 0.8], fov: 39 },
  { p: 0.51, pos: [3.15, 1.05, 3.65], look: [3.9, 0.36, 2.1], fov: 38 },
  { p: 0.58, pos: [3.35, 0.88, 3.38], look: [3.9, 0.38, 2.1], fov: 36 },

  // Act 5: Boyfriend crochets patchwork blanket & drapes around her
  { p: 0.63, pos: [1.85, 1.25, 4.35], look: [2.35, 0.24, 2.75], fov: 38 },
  { p: 0.72, pos: [2.25, 1.38, 4.5], look: [2.8, 0.28, 2.55], fov: 39 },
  { p: 0.77, pos: [3.15, 1.05, 3.72], look: [3.85, 0.36, 2.15], fov: 37 },

  // Act 6: THE GRAND REVEAL - Continuous smooth crane zoom-out over Giant Heart Tapestry
  { p: 0.81, pos: [2.1, 4.6, 6.2], look: [1.0, 0.1, 0.8], fov: 43 },
  { p: 0.86, pos: [0.4, 10.8, 9.6], look: [0.0, 0.0, 0.4], fov: 45 },
  { p: 0.905, pos: [0.0, 13.8, 10.8], look: [0.0, 0.0, 0.5], fov: 46 },

  // Act 7: Final secret pocket inside the heart
  { p: 0.955, pos: [0.0, 2.25, 5.1], look: [0.0, 0.14, 3.0], fov: 38 },
  { p: 1.0, pos: [0.0, 1.75, 4.45], look: [0.0, 0.16, 3.0], fov: 37 },
];

const _posA = new THREE.Vector3();
const _posB = new THREE.Vector3();
const _lookA = new THREE.Vector3();
const _lookB = new THREE.Vector3();

export function evaluateCameraRig(
  progress: number,
  outPos: THREE.Vector3,
  outLook: THREE.Vector3,
  isPortraitMobile: boolean
): number {
  const p = clamp01(progress);
  let i = 0;
  while (i < CAMERA_KEYFRAMES.length - 2 && p > CAMERA_KEYFRAMES[i + 1].p) {
    i++;
  }
  const kfA = CAMERA_KEYFRAMES[i];
  const kfB = CAMERA_KEYFRAMES[i + 1];
  const t = smoothstep(kfA.p, kfB.p, p);

  _posA.set(...kfA.pos);
  _posB.set(...kfB.pos);
  _lookA.set(...kfA.look);
  _lookB.set(...kfB.look);

  outPos.lerpVectors(_posA, _posB, t);
  outLook.lerpVectors(_lookA, _lookB, t);

  const fov = THREE.MathUtils.lerp(kfA.fov, kfB.fov, t);
  // Pull back subtly on narrow portrait screens so scenes stay comfortably framed
  if (isPortraitMobile) {
    const offset = outPos.clone().sub(outLook);
    offset.multiplyScalar(1.28);
    outPos.copy(outLook).add(offset);
    return Math.min(54, fov + 5);
  }
  return fov;
}
