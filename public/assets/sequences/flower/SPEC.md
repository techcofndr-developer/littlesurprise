# Phase 2 Asset Production Specification — "The Photograph Comes Alive"

## 1. Required Starting Image
- **File**: `public/assets/opening/yarn-hook-hero.jpg` (Available)
- **Visual**: Hand-wound dusty-pink merino wool yarn ball with visible soft fibres and twisted plies, resting beside a carved natural wooden crochet hook and a gentle curling loose strand on warm ivory linen (`#ECE8DF`).

## 2. Required Ending Image
- **File**: `public/assets/sequences/flower/keyframe-end.jpg`
- **Visual**: A completed three-dimensional handmade dusty-pink wool crochet flower (8 textured interlocking petals with a warm cream-gold crocheted center) resting on the identical warm ivory linen surface beside the slightly smaller dusty-pink yarn ball and wooden crochet hook, connected by the same continuous yarn strand.

## 3. Animation Duration & Frame Count
- **Animation duration**: `6.0 seconds` (recommended `5–6s` seamless continuous shot).
- **Recommended frame count**: `150 frames` (`25 fps` equivalent, scrubbed continuously by scroll progress `10% → 100%`).

## 4. Resolution & Format
- **Resolution**: `1920 × 1080` (or `1440 × 1440` square macro matching the opening photograph's framing so neither desktop nor mobile crops any subject).
- **Format**: WebP (`quality 85`, filename `frame_0001.webp` through `frame_0150.webp`).

## 5. Camera Movement
- `0–10%` (`Opening`): Locked overhead-angled macro still frame matching `yarn-hook-hero.jpg`.
- `10–35%` (`Awakening`): Smooth subtle dolly push-in (`~12%` closer) centering the yarn ball, loose strand, and wooden hook.
- `35–90%` (`Construction`): Steady, calm stop-motion/macro tripod perspective with negligible breathing drift while stitches form in the foreground center-left of the hook.
- `90–100%` (`Bloom Reveal`): Gentle `~8%` pull-back as the completed 3D crochet flower unfolds its petals.

## 6. Lighting Requirements
- Soft, diffused natural morning window light entering from the upper-right, casting velvety, low-contrast shadows toward the lower-left.
- Matte wool specular response (zero plastic sheen), warm ivory linen surface (`#ECE8DF`–`#F7F3EA`), consistent color temperature (`~5200K` soft daylight) from `frame_0001` through `frame_0150`.

## 7. File Naming Convention
- Directory: `public/assets/sequences/flower/`
- Pattern: `frame_0001.webp`, `frame_0002.webp`, ..., `frame_0150.webp` (4-digit zero-padded, 1-indexed).

## 8. Video / Image-to-Video Generation Prompt
> **Start Keyframe**: `yarn-hook-hero.jpg` | **End Keyframe**: `keyframe-end.jpg`
>
> "Seamless photorealistic macro stop-motion video on a warm ivory linen tabletop under soft upper-right morning window light. Beginning strictly from the exact starting frame, the dusty-pink merino wool yarn ball gently rotates as its loose strand slides smoothly forward. The carved wooden crochet hook lifts effortlessly and begins crocheting in delicate, fluid stop-motion: catching the dusty-pink yarn, pulling real interlocking chain stitches, looping a circular magic ring, and building individual textured crochet petals stitch by stitch. With the final stitch locked, the flat crochet petals slowly fold upward and blossom into a three-dimensional handmade crochet flower resting beside the wooden hook and slightly smaller yarn ball. Zero hands, zero text, zero camera cuts, consistent soft wool fibres, consistent warm ivory linen background, subtle velvety shadows, 25fps smooth motion."
