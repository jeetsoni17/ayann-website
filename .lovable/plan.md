# AYANN luxury redesign

A visual redesign of the existing page. The launch timestamp, countdown maths, waitlist rules, the sign-up function, the database table and the Netlify settings stay as they are.

## What was checked

- The page is one screen (`src/routes/index.tsx`) plus the waitlist window. All the arcade elements you listed are in that one file.
- The launch time is stored once as `2027-01-13T12:12:00Z`, which is 13 January 2027, 17:42 IST. It stays untouched.
- The watch hands currently run clockwise from the visitor's local clock. They will be rebuilt to follow the countdown instead.
- The waitlist window sends to the Netlify sign-up function at `/api/waitlist`. Only its look and wording change.
- No AYANN logo, Devanagari mark or product photo exists in the project. The logo will be set in Cinzel and the watch stays an illustration, not a depiction of the real product. Upload the originals at any time and they replace the fallback.
- One caveat carried over: a real sign-up on the Netlify site has not been confirmed since the database switch. Sign-up cannot store emails inside the Lovable preview, so here I can check the form, validation and error states only.

## 1. Foundations

- Replace the colours with your eight named shades, as shared design tokens. Gold only on the watch, hairlines and the button's hover border.
- Fonts, three families: Cormorant Garamond (headline, countdown numerals, modal headings), Cinzel (AYANN logo, small uppercase labels), Jost (form fields and small print). Silkscreen, VT323 and Instrument Serif are removed.
- Remove the graph-paper grid, corner squares and frame lines. Add a barely visible paper grain, a soft warm vignette and a soft shadow beneath the watch.

## 2. The watch, redrawn in 16-bit

- Drawn pixel by pixel in code on a grid roughly 3.5 times finer than today (about 336 × 448 pixels, up from 96 × 128), with one pixel size throughout.
- Case: champagne gold in five to six tones from bronze shadow to soft-gold highlight, thin bezel, shaped lugs, a ribbed crown, a light edge along the upper left and a shaded step between bezel, crystal and dial.
- Dial: ivory to champagne with faint concentric rings, a fine minute track, applied gold indices, a recessed small-seconds dial at 6 with its own track, and AYANN under 12.
- Strap: oxblood leather with dithered grain, tonal stitching, a darker fold near the lugs and a soft highlight down the centre.
- No black outlines; edges are defined by darker shades of the same material.
- A faint diagonal glint crosses the crystal about every 20 seconds.
- Floating gears, loose screws and the open-heart gear window are removed.

## 3. Anticlockwise hands

- Every frame, the hand angles are worked out from the time left until launch, never from a running animation:
  - seconds hand: one turn per 60 seconds
  - minute hand: one turn per 60 minutes
  - hour hand: one turn per 12 hours
  - small-seconds hand: one turn per 60 seconds
- As the time left shrinks, each angle shrinks, so every hand travels from 12 towards 11, 10 and 9. The hands always agree with the numbers beside them.
- Because the angle is recalculated from the real time, a refresh, a tab switch or a completed turn cannot cause a jump.
- Smooth sweep, paused while the tab is hidden. Case, dial and strap never move.
- At launch the hands come to rest at 12. With reduced motion on, the hands update once a second without sweeping.

## 4. Layout and copy

```text
Desktop (6-8% side margins, one viewport)
+----------------------------+----------------------------------+
| AYANN                      |                                  |
|                            |                                  |
| Good things                |          [ 16-bit watch ]        |
| take time.                 |                                  |
|                            |                                  |
| 13 January 2027 · 17:42 IST|                                  |
| 00 | 00 | 00 | 00          |                                  |
| DAYS HOURS MINUTES SECONDS |                                  |
| [ Join the Waitlist ]      |        (small watchmaker)        |
+----------------------------+----------------------------------+
        about 45%                       about 55%

Mobile (centred): AYANN / headline / watch / date / countdown row / button
```

- Visible copy is exactly the list in your section 8. Everything in your removal list goes, including the marquee, status badge, labels and play icon.
- Headline 80-104px on desktop and 44-56px on mobile; "take time." in burgundy italic.
- Countdown: serif tabular numerals, thin gold vertical lines between values, small spaced labels, no boxes. A value fades softly when it changes. The blinking colons go.
- Button: burgundy, ivory lettering, about 224 × 56px, fine border, turning slightly deeper with a gold border over 300ms on hover.
- After launch the countdown is still replaced by "The time has come.", in the new serif.
- Page title and share text keep "AYANN — Good things take time".

## 5. Watchmaker

- Redrawn small in the same 16-bit style: seated figure with loupe, brass lamp with a warm pool of light, wooden bench, tools and a tiny movement. No text.
- One small hand adjustment every few seconds.
- Shown on desktop only, low in the watch column. If it crowds the composition in the screenshots at any size, I remove it rather than keep it.

## 6. Waitlist window

- Ivory panel, fine border, serif heading "An Invitation to AYANN", your supporting line, minimal fields with clear labels, burgundy "Join the Waitlist" button.
- Success: "You are on the list." and "We look forward to sharing this moment with you." The star burst is replaced by a quiet fade and a thin gold rule.
- Fade in and out only. Email field, consent box, privacy note, hidden spam trap, validation, error messages, double-submit guard and the request to the sign-up function are unchanged.

## 7. Motion

- Gentle page fade-in, then headline, date, countdown and button revealed in sequence.
- Cursor-following movement is removed.
- Reduced-motion visitors get no reveals and no glint.

## 8. Checks before finishing

- Screenshots reviewed at 1920×1080, 1440×900, 1366×768, 1024×768, 430×932, 390×844, 375×812 and 320×568: no sideways scrolling, full watch visible, countdown on one row.
- Hands: with the clock frozen at chosen moments, each hand sits at the expected angle, and moving time forward moves it anticlockwise, including across a full turn.
- Countdown: same values in three time zones, never negative, "The time has come." at zero.
- Waitlist window: opens, keyboard use, validation messages, failure message, and success shown only after a confirmed reply.
- Existing tests updated for the new date wording, plus a new test for the hand-angle rule. Full build run.

## Technical details

- `src/styles.css`: palette tokens in oklch, font tokens, paper grain and vignette utilities; remove grid, gear, marquee, blink, hammer and old hand keyframes.
- `src/routes/__root.tsx`: swap the Google Fonts link.
- `src/lib/launch.ts`: only `launchDateLabel` changes to "13 January 2027 · 17:42 IST"; add a pure `handAngles(remainingMs)` function next to `countdownParts`.
- New `src/components/watch/`: a palette-indexed pixel renderer that paints the static watch once to a canvas; a second canvas of the same grid for the hands, redrawn with `requestAnimationFrame` so the hands stay pixel-aligned instead of being rotated smooth shapes. Canvases scale by whole multiples with `image-rendering: pixelated` for Retina. No React re-render per frame.
- `src/routes/index.tsx`: new layout; `useNow` and `countdownParts` kept.
- `src/components/waitlist-modal.tsx`: markup, classes and copy only; `submitWaitlist` and the schema untouched.
- Not touched: `netlify/`, the migration, `src/lib/waitlist.ts`, `src/lib/waitlist-client.ts`, `package.json` build script.
- `AGENTS.md`: replace the outdated Netlify Forms rules and the "CSS-animated hands" rule with the current setup. `roadmap.md` refreshed.
