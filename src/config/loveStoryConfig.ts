export const STORY_PALETTE = {
  warmIvory: "#F3EEE6",
  warmIvoryGlow: "#F8F4EE",
  comfortWarmBg: "#F6EAE3",
  dustyRose: "#B98294",
  dustyRoseLight: "#D7ACB9",
  dustyRoseDark: "#8F5A6B",
  deepPlum: "#402632",
  plumMuted: "#6F4E5D",
  softLavender: "#C7B7D8",
  softLavenderDark: "#9A87B0",
  sageGreen: "#A8B69A",
  sageGreenDark: "#7C8C6E",
  butterYellow: "#E8D6A1",
  butterYellowDark: "#C8AF6F",
  linenPaper: "#FAF6F0",
  linenShadow: "#5C473F",
} as const;

export interface BookPageEntry {
  readonly id: number;
  readonly text: string;
  readonly motif: "rose" | "daisy" | "lavender" | "heart" | "story";
}

export interface LoveStoryConfig {
  /** Girlfriend's name or affectionate nickname used in subtle personalisation */
  readonly recipientName: string;
  /** Sign-off / sender label */
  readonly senderSignOff: string;
  /** Document metadata */
  readonly metadata: {
    readonly title: string;
    readonly description: string;
  };
  /** Chapter 1 — Minimalist Opening */
  readonly opening: {
    readonly eyebrow: string;
    readonly headline: string;
    readonly bodyLines: readonly string[];
    readonly whisper: string;
    readonly scrollCue: string;
    readonly skipToLetterLabel: string;
  };
  /** Chapter 2 — One Little Thread */
  readonly thread: {
    readonly caption: string;
  };
  /** Chapter 3 — First Crochet Flower */
  readonly firstFlower: {
    readonly tapHint: string;
    readonly completionHeadline: string;
    readonly completionSubline: string;
    readonly petalMessages: readonly [string, string, string, string, string];
  };
  /** Chapter 4 — Flowers That Never Wilt */
  readonly bouquet: {
    readonly headline: string;
    readonly subline: string;
    readonly touchHint: string;
  };
  /** Chapter 5 — My Favourite Story */
  readonly book: {
    readonly coverTitle: string;
    readonly coverSubtitle: string;
    readonly scrollHint: string;
    readonly bookmarkNote: string;
    readonly pages: readonly BookPageEntry[];
  };
  /** Chapter 6 — A Little Comfort Corner */
  readonly comfortCorner: {
    readonly preHugLines: readonly [string, string];
    readonly buttonLabel: string;
    readonly buttonHoldingLabel: string;
    readonly duringHugLines: readonly [string, string];
  };
  /** Chapter 7 — One Last Thing & Personal Letter */
  readonly envelope: {
    readonly headline: string;
    readonly subline: string;
    readonly pullHint: string;
    readonly accessibleOpenLabel: string;
    readonly letterParagraphs: readonly string[];
    /** Optional personal audio note URL in /public (e.g. "/audio/voice-note.mp3"). Null disables audio UI. */
    readonly voiceNoteUrl: string | null;
    readonly voiceNoteLabel: string;
  };
  /** Final Secret Reveal — Completed Heart Tapestry */
  readonly finale: {
    readonly headline: string;
    readonly subline: string;
    readonly replayLabel: string;
    readonly comfortCornerLabel: string;
  };
}

/**
 * Central editable personalisation configuration.
 * Edit recipient details, flower compliments, book pages, personal letter,
 * or add an optional voice note path here without touching component code.
 */
export const LOVE_STORY_CONFIG: LoveStoryConfig = {
  recipientName: "my love",
  senderSignOff: "Always yours.",
  metadata: {
    title: "For you, always.",
    description: "A little handcrafted world made stitch by stitch.",
  },
  opening: {
    eyebrow: "FOR YOU, ALWAYS",
    headline: "Hey, my love.",
    bodyLines: [
      "I know today might not be the easiest.",
      "So I made you a little something.",
    ],
    whisper: "Something you won't see coming.",
    scrollCue: "Scroll whenever you're ready.",
    skipToLetterLabel: "Skip to letter",
  },
  thread: {
    caption: "Everything beautiful starts somewhere.",
  },
  firstFlower: {
    tapHint: "Touch any petal",
    completionHeadline: "Oh, look what you made.",
    completionSubline: "A little flower, just for you.",
    petalMessages: [
      "You make ordinary days beautiful.",
      "I love the little things about you.",
      "You deserve all the softness in the world.",
      "You never have to pretend you're okay with me.",
      "I'm so lucky to have you.",
    ],
  },
  bouquet: {
    headline: "If I could, I'd bring you flowers every day.",
    subline: "So I made you some that will never wilt.",
    touchHint: "Tap the blooms gently",
  },
  book: {
    coverTitle: "My Favourite Story",
    coverSubtitle: "Stitched for you",
    scrollHint: "Tap or swipe to turn pages",
    bookmarkNote: "Keep this place in my heart.",
    pages: [
      {
        id: 1,
        text: "If my life were a book, you'd be my favourite chapter.",
        motif: "rose",
      },
      {
        id: 2,
        text: "I love the way you make even the most ordinary moments feel special.",
        motif: "daisy",
      },
      {
        id: 3,
        text: "You don't have to be happy all the time. I love you on the quiet days too.",
        motif: "lavender",
      },
      {
        id: 4,
        text: "Even when you're tired, uncomfortable, or just not feeling like yourself, you're still my favourite person.",
        motif: "heart",
      },
      {
        id: 5,
        text: "And if I could choose my story again, I'd still choose you.",
        motif: "story",
      },
    ],
  },
  comfortCorner: {
    preHugLines: [
      "I wish I could take away every little thing that hurts.",
      "But until I can hold you, here's something close.",
    ],
    buttonLabel: "Hold for a hug",
    buttonHoldingLabel: "Right here with you...",
    duringHugLines: [
      "You don't have to do anything today.",
      "Just rest. I'm here.",
    ],
  },
  envelope: {
    headline: "There's one last thing.",
    subline: "Pull the little thread.",
    pullHint: "Tap or drag the loose thread down",
    accessibleOpenLabel: "Open letter",
    letterParagraphs: [
      "My love,",
      "I know some days feel heavier than others, and I wish I could be there to make them a little easier.",
      "I made this because I wanted you to have something that could make you smile, even if only for a moment.",
      "Every little flower, every stitch, and every word is a reminder of how much you mean to me.",
      "You don't need to be cheerful or productive today. You don't need to pretend you're feeling fine.",
      "Just be yourself.",
      "Rest as much as you need.",
      "And remember that you're loved, even on the days when you don't feel your best.",
      "Always yours.",
    ],
    voiceNoteUrl: null,
    voiceNoteLabel: "Listen to a quiet note from me",
  },
  finale: {
    headline: "Every little thread led me back to you.",
    subline: "Made with love. Only for you.",
    replayLabel: "Replay",
    comfortCornerLabel: "Return to comfort corner",
  },
};
