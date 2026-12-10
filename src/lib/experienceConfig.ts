export const PALETTE = {
  vanillaCream: "#FFF5E8",
  warmLinen: "#F7EBDD",
  strawberryMilk: "#F5DCE4",
  dustyRose: "#D89AA8",
  sageGreen: "#A8B89A",
  deepSage: "#7F9372",
  softLavender: "#C9B8DC",
  warmBerry: "#844C60",
  sunflowerGold: "#E6C173",
  terracottaWood: "#8C6850",
  lightBirch: "#C9A789",
  inkBerry: "#52323E",
  softCharcoal: "#4A3A40",
} as const;

export type HairstyleOption = "long-wavy" | "bob" | "ponytail" | "short-curly" | "neat-part";

export interface PersonalizationConfig {
  girlfriendName: string;
  girlfriendInitial: string;
  senderName: string;
  girlfriendHairstyle: HairstyleOption;
  girlfriendHairColor: string;
  girlfriendOutfitColor: string;
  senderHairstyle: HairstyleOption;
  senderHairColor: string;
  senderOutfitColor: string;
  bookPhotoUrl: string | null;
  voiceNoteUrl: string | null;
}

export const DEFAULT_PERSONALIZATION: PersonalizationConfig = {
  girlfriendName: "My Love",
  girlfriendInitial: "A",
  senderName: "Yours always",
  girlfriendHairstyle: "long-wavy",
  girlfriendHairColor: "#4A3634",
  girlfriendOutfitColor: "#C9B8DC",
  senderHairstyle: "short-curly",
  senderHairColor: "#3D2E2C",
  senderOutfitColor: "#A8B89A",
  bookPhotoUrl: null,
  voiceNoteUrl: null,
};

/**
 * Spatial coordinates of every act on the Giant Heart Tapestry (XZ plane).
 * During Acts 1-5, the macro camera keeps each area isolated so the heart
 * silhouette is completely hidden until the Act 6 zoom-out.
 */
export const SCENE_ANCHORS = {
  opening: [-5.4, 0, -3.1] as [number, number, number],
  bouquet: [-4.2, 0, -2.0] as [number, number, number],
  book: [4.5, 0, -2.3] as [number, number, number],
  characters: [3.9, 0, 2.1] as [number, number, number],
  blanketWorkshop: [1.9, 0, 2.9] as [number, number, number],
  heartTip: [0, 0, 7.6] as [number, number, number],
  secretPocket: [0, 0.08, 3.0] as [number, number, number],
  center: [0, 0, 0.4] as [number, number, number],
} as const;

export const TIMELINE_RANGES = {
  opening: [0.0, 0.07] as const,
  flowerFold: [0.07, 0.145] as const,
  bouquet: [0.145, 0.25] as const,
  bookTravel: [0.25, 0.28] as const,
  bookBuild: [0.28, 0.335] as const,
  bookPages: [0.335, 0.43] as const,
  usTravel: [0.43, 0.455] as const,
  usBuild: [0.455, 0.54] as const,
  usHug: [0.54, 0.60] as const,
  blanketBuild: [0.60, 0.725] as const,
  blanketDrape: [0.725, 0.77] as const,
  grandReveal: [0.77, 0.91] as const,
  secretPocket: [0.91, 1.0] as const,
} as const;

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function rangeProgress(progress: number, start: number, end: number): number {
  if (end <= start) return progress >= end ? 1 : 0;
  return clamp01((progress - start) / (end - start));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export const BOOK_PAGES = [
  {
    line: "You would be the chapter I'd read again and again.",
    secretNote: "Even the quiet mornings with you feel like magic.",
    motif: "rose" as const,
  },
  {
    line: "The little things about you are my favourite things.",
    secretNote: "The way you curl up when you're tired.",
    motif: "daisy" as const,
  },
  {
    line: "Even your quietest days are beautiful to me.",
    secretNote: "I notice how hard you try, even on heavy days.",
    motif: "tulip" as const,
  },
  {
    line: "You don't have to feel okay for me to love you.",
    secretNote: "I am always right here in your corner.",
    motif: "heart" as const,
  },
  {
    line: "Some days are for achieving things. Today can simply be for resting.",
    secretNote: "Let me carry a little of the weight today.",
    motif: "photo" as const,
  },
] as const;

export const LETTER_PARAGRAPHS = [
  "My love,",
  "I know your body might be making today a little harder than usual.",
  "I wish I could take away your discomfort, bring you your favourite food, wrap you in a blanket and sit beside you until you feel better.",
  "Since I can't make everything disappear, I made you this.",
  "A little world built slowly, carefully, one stitch at a time.",
  "You don't have to smile for me today.",
  "You don't have to be productive.",
  "You don't have to pretend you're feeling fine.",
  "You can simply rest and let yourself be loved.",
  "And whenever you need a little comfort, this will always be here for you.",
  "I love you on the easy days, the difficult days and every day in between.",
] as const;
