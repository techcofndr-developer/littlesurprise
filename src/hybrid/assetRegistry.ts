export type HybridStageKind = "still-hero" | "image-sequence" | "interactive-3d";

export interface HybridStageAsset {
  id: string;
  title: string;
  kind: HybridStageKind;
  /** Scroll range [start, end] in normalized master timeline (0..1) */
  scrollRange: readonly [number, number];
  /** Primary asset path for still-hero or starting keyframe */
  stillSrc?: string;
  /** Optional ending keyframe reference */
  endKeyframeSrc?: string;
  /** Optional source video fallback URL */
  videoSrc?: string;
  /** Sequence pattern e.g. /assets/sequences/flower/frame_{index}.webp */
  sequencePattern?: string;
  frameCount?: number;
  status: "ready" | "pending-asset";
  missingAssetNote?: string;
}

export const OPENING_HERO_ASSET: HybridStageAsset = {
  id: "opening-yarn-hook",
  title: "Opening Studio — Dusty-Pink Yarn & Wooden Hook",
  kind: "still-hero",
  scrollRange: [0.0, 0.36],
  stillSrc: "/assets/opening/yarn-hook-hero.jpg",
  status: "ready",
};

export const PHASE2_FLOWER_SEQUENCE_ASSET: HybridStageAsset = {
  id: "flower-transformation-sequence",
  title: "Phase 2 — Yarn Unravelling to 3D Crochet Flower",
  kind: "image-sequence",
  scrollRange: [0.22, 0.96],
  stillSrc: "/assets/opening/yarn-hook-hero.jpg",
  endKeyframeSrc: "/assets/sequences/flower/keyframe-end.jpg",
  videoSrc: "/animations/crochet_construction.mp4",
  sequencePattern: "/assets/sequences/flower/frame_{index}.webp",
  frameCount: 135,
  status: "ready",
};

export const HYBRID_EXPERIENCE_MANIFEST: HybridStageAsset[] = [
  OPENING_HERO_ASSET,
  PHASE2_FLOWER_SEQUENCE_ASSET,
];
