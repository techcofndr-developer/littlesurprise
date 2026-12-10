export type HybridStageKind = "still-hero" | "image-sequence" | "interactive-3d";

export interface HybridStageAsset {
  id: string;
  title: string;
  kind: HybridStageKind;
  /** Scroll range [start, end] in normalized master timeline (0..1) */
  scrollRange: readonly [number, number];
  /** Primary asset path for still-hero or poster frame */
  stillSrc?: string;
  /** Optional sequence pattern e.g. /assets/sequences/flower/frame_{0001}.webp */
  sequencePattern?: string;
  frameCount?: number;
  /** Explicit availability flag so missing assets are surfaced rather than faked */
  status: "ready" | "pending-asset";
  missingAssetNote?: string;
}

export const OPENING_HERO_ASSET: HybridStageAsset = {
  id: "opening-yarn-hook",
  title: "Opening Studio — Dusty-Pink Yarn & Wooden Hook",
  kind: "still-hero",
  scrollRange: [0.0, 1.0],
  stillSrc: "/assets/opening/yarn-hook-hero.jpg",
  status: "ready",
};

/**
 * Manifest for the future hybrid cinematic chapters.
 * Intentionally left un-rendered until the opening screen design is approved.
 */
export const HYBRID_EXPERIENCE_MANIFEST: HybridStageAsset[] = [
  OPENING_HERO_ASSET,
  {
    id: "flower-bouquet-sequence",
    title: "Chapter 1 — First Stitch to Bouquet",
    kind: "image-sequence",
    scrollRange: [0.1, 0.3],
    sequencePattern: "/assets/sequences/flower/frame_{index}.webp",
    frameCount: 120,
    status: "pending-asset",
    missingAssetNote: "Rendered flower crochet sequence not yet generated (awaiting opening approval).",
  },
  {
    id: "book-sequence",
    title: "Chapter 2 — The Crochet Book",
    kind: "image-sequence",
    scrollRange: [0.3, 0.5],
    sequencePattern: "/assets/sequences/book/frame_{index}.webp",
    frameCount: 120,
    status: "pending-asset",
    missingAssetNote: "Rendered book sequence not yet generated (awaiting opening approval).",
  },
  {
    id: "us-interactive",
    title: "Chapter 3 — Amigurumi Us & Hug Interaction",
    kind: "interactive-3d",
    scrollRange: [0.5, 0.72],
    status: "pending-asset",
    missingAssetNote: "Interactive 3D amigurumi scene awaiting opening approval.",
  },
  {
    id: "heart-reveal-sequence",
    title: "Chapter 4 — Giant Heart Tapestry & Final Letter",
    kind: "image-sequence",
    scrollRange: [0.72, 1.0],
    sequencePattern: "/assets/sequences/heart/frame_{index}.webp",
    frameCount: 140,
    status: "pending-asset",
    missingAssetNote: "Rendered heart reveal sequence not yet generated (awaiting opening approval).",
  },
];
