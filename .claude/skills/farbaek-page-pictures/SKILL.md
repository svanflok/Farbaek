---
name: farbaek-page-pictures
description: Make and check the pictures on Farbaek's public pages, honestly - photographs of Farbaek's own screens at a size people can read, or a Pixabay or Pexels photograph or clip, chosen, cut out, recoloured and credited - and look at the finished page one screenful at a time. Use this whenever a public page in the Farbaek repo needs a product screen, a hero picture, a film, a social preview image or before-and-after screenshots, or when a page's pictures look small, blurry, empty or generic.
---

# Pictures for Farbaek's public pages

A page's pictures are its evidence. A visitor believes the big screen in the green frame before they believe the sentence beside it, so a picture has to be true, large and readable. This skill is how the homepage's were made (ADR 0382). Read `farbaek-ui` and `farbaek-human-made` first.

## Pick the kind of picture

| The page needs to show | Use | Never |
| --- | --- | --- |
| What Farbaek's screens do | A photograph of the real component with its labelled sample data | A drawn dashboard, or a screen that doesn't exist |
| Something made with Images or Video | A real result from the studio, made in the owner's account | Anything else presented as if the studio made it |
| A product, a place or a mood, until a real result exists | A Pixabay or Pexels photograph or clip (below) | A drawing of a product, a picture with a brand on it, a stock photo of a person |

If what you need doesn't exist, leave a plain space and write the owner a brief: subject, light, crop, size.

## Photograph a screen

1. Make a throwaway route that renders the one component on white (`src/app/zz-shots/`), with the film stage's sample state (`src/components/films/stage/app-ui.tsx`, `src/content/chat-samples.ts`). It is never committed.
2. Set the component to the width it will be **shown** at, and photograph it at twice that density. Text on the page is then the size it is in the product. Don't shrink a wide screen to fit: crop it.
3. Take a second photograph for phones, at a phone's width, so its lines wrap for the space they have.
4. Crop on a natural edge: a card's border, the gap between two rows. A line of text cut through its middle reads as a mistake; a panel running out of its frame reads as depth.
5. Save as WebP beside the component that shows it and import it, so its address changes when it does. Show it with `Shot` (`src/components/marketing/home/shot.tsx`).

## Use a photograph or a clip

The owner asked for Pixabay or Pexels (2026-12-28). A real photograph beats a drawing of a product every time: the drawn bag, headphones and film stills on `/build` looked like toys beside the interface round them.

1. Read that picture's licence line. Search for one subject on a plain backdrop, in one strong colour, with one light. Look at ten before choosing one.
2. Refuse any with a brand name or logo on the product, a recognisable person, a watermark, or a filter you can name.
3. Download it and keep it in the repository. Never link to the library's own address: those links expire, and they tell another company who visits.
4. Add it to `MEDIA-CREDITS.md`. Give the maker's name and a link on the page when the picture stands for a result; "photos from Pixabay" in the note is enough inside a labelled mockup.

**Cut out a product** photographed on white with `node .claude/skills/farbaek-page-pictures/scripts/cutout.mjs photo.jpg out.webp 900`, then draw its shadow with a radial gradient. Glossy things reflect their backdrop, so leave those on it.

**Change a flat backdrop's colour** without touching a black or grey product: lay a colour over the photograph with `mix-blend-hue`. It changes the hue and nothing else, so the light and the shadow stay true (`Product` in `src/components/showcase/mockups.tsx`).

**A clip** is cut with ffmpeg to what the frame shows (H.264, no sound, under about 1.2 MB, no wider than it is drawn), its last second dissolved into its first so it can loop, and served from `public/media`. Show it with `FilmLoop`: it loads once the page is idle and its frame is near the screen, plays over and over while it can be seen, stops with the page's one pause (ADR 0384), and shows its still picture and a play button under reduced motion or Save-Data.

## Look at the page

`scripts/walk.mjs` photographs a running build one screenful at a time. A single full-length screenshot hides exactly what goes wrong: lazy pictures that hadn't loaded, a sticky header over a title, motion caught halfway.

Look at 320, 375, 768, 1024, 1440 and 1920 wide, then 1440 in dark, then without scripts. For each screenful ask: what do I read first, is any word cut or under 14px, does anything touch that shouldn't, and is there a hole where nothing is.

## Before it is done

- [ ] Every screen shown exists in the product, with sample data that says it is a sample.
- [ ] Nothing not made by a studio is presented as made by one; the page says who made it.
- [ ] No text in a screen is under 14px where it is shown in front; phones have their own photographs.
- [ ] No line of text is cut through; nothing important sits under another panel.
- [ ] Alt text says what the picture shows, or is empty when the words beside it already do.
- [ ] Sizes are fixed, so nothing moves as pictures load; the first screen's are eager and the rest lazy.
- [ ] Looked at in light and dark, on a phone and a wide desktop, one screenful at a time.
- [ ] The throwaway route is gone from `git status`.
