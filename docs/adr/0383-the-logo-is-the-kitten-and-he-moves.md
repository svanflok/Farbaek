# ADR 0383: The logo is the kitten, and he moves

- **Status:** accepted (stage 372, 2026-12-28)
- **Builds on:** ADR 0052 (phone performance), ADR 0055 (no filters), ADR 0227 (Dark), ADR 0382 (the homepage)
- **Replaces:** the artwork and the white paper of ADR 0226 (the black cat)

## Context

On 2026-12-28 the owner supplied a new logo, a black kitten sitting with his tail curled, and asked for three things: use it as Farbaek's logo, remove the old one, and give it movement and a third dimension somewhere, designed well.

The image arrived as a 1,254 pixel picture with a grey checkerboard printed behind the drawing, not a transparent background. It is black, so on a dark page it can't be seen by itself.

## Decision

**The logo is a vector.** `node scripts/brand/kitten.mjs` traces the owner's image (`scripts/brand/farbaek-kitten-source.webp`) into curves and writes `public/brand/farbaek-logo-v3.svg`: 848 by 1088, 18 KB, sharp at every size. Laid over the owner's image, 0.24% of its pixels differ, nearly all of them on the soft edge. Nothing is redrawn by hand.

**He carries a white cut edge.** The drawing has a thin white border, like a sticker. On white it can't be seen; on a dark page it is what shows him. It replaces the white paper that ADR 0226 drew behind the logo in CSS, so `--logo-paper`, `img[data-brand-logo]` and `[data-brand-paper]` are gone. He is never inverted.

**A new address for new artwork**, as before: `-v3`. The old files are deleted and the service worker removes its kept copies of both earlier logos. `node scripts/brand-assets.mjs` makes every icon from the vector: browser tab, installed app, Android, iPhone, desktop and Store.

**The moving kitten is the same drawing with depth.** `kitten.mjs` also makes his body: the outline is inflated like a cushion into three pieces (tail, body, head), 35 KB together, and the drawing is painted on it as he turns. `figure.ts` draws it with WebGL directly, so the page takes no 3D library. He is polished black, lit by one window.

**He pays attention.** He looks towards the pointer, or at the box while someone types, or at the piece of work just chosen (`data-shown-by`). A press makes him hop and turn once. Every nine seconds he turns round by himself, though not while someone is writing (ADR 0384). Off screen, or once the page is paused, he closes his eyes after nine seconds and drawing stops.

**Where he is.** At the front of the homepage's pictures, and sitting on the name in the public footer. Everywhere else the logo is the still drawing, and in the public header it leans a little when pointed at.

## When he doesn't move

The still drawing is in the page from the first paint, and the figure takes its place only when it is ready, near the screen and the browser is idle. It never loads with Save-Data, without WebGL or without scripts. Under reduced motion he is drawn once and stays still. He is hidden from screen readers and takes no focus: the logo beside the name already says Farbaek, and nothing can be done only by pressing him.

## Why not the obvious alternatives

- **A model made in a 3D program.** It would be another cat that resembles the logo. This one is the logo.
- **three.js,** which `/build` already uses. It is several times heavier than the whole figure, on the page that must load fastest.
- **An animated file (video, GIF, Lottie).** It can't look at what a person is doing.
- **Keep the white paper on dark pages.** A box round a cat is a box. The cut edge follows him.

## Consequences

- The phone and desktop apps show the new logo when their next versions are released. Their files are ready in the repository.
- A change to the drawing starts at the source image: run `kitten.mjs`, then `brand-assets.mjs`, with a new number in the file's name.
- The films recorded before 2026-12-28 showed an earlier logo and were recorded again.
