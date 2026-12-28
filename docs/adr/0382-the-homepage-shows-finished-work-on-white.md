# ADR 0382: The homepage shows finished work on plain white

- **Status:** accepted (stage 372, 2026-12-28)
- **Builds on:** ADR 0008 (White Signal), ADR 0214 (the spaces), ADR 0383 (the kitten), ADR 0384 (how it moves), ADR 0227 and 0232 (Dark for every page).
- **Replaces, for the homepage only:** the sizes in ADR 0211, the aura and spectrum light of ADR 0217, and the figure of stage 201.

## Context

The owner asked for the homepage to have the quality of netlify.com's, and more: pure white from edge to edge, one working box in the first screen, large true pictures of the product, nothing invented and nothing that looks generated. The header and footer it shares with the other public pages could change; the other pages could not. The plan, what was studied and what was rejected are in `DESIGN.md`.

## Decision

- **White is a token, not a colour in the page.** `--page` is `#ffffff` by day and the dark page colour at night. The header, the footer and every homepage section use it. The homepage marks itself with `data-home`, and its own stylesheet turns `--canvas` into `--page` while it is on screen, so the edges and the space past them are white too. Every other page keeps `--canvas`.
- **Four solid space colours for frames** (`media-chat`, `media-images`, `media-video`, `media-build`, with `media-on` for words on them). They are media tokens: the same by day and night, because white words and pictures sit on them. They colour a product frame, a chosen tab or a chosen button, always for their own space, and never a section.
- **Larger titles on the homepage alone:** `HERO_TITLE`, `HOME_TITLE`, `HOME_PART` and `HOME_LEAD` in `titles.ts`, 42px to 80px for the headline and 34px to 60px for a section. The design test and the responsive audit know the homepage's limits; every other page keeps its own.
- **The box works before anyone signs in, and before scripts load.** It is a form whose only named field is the space, so typed words can't reach an address. With scripts, the words wait in this browser under the keys the app already reads, and are in that space's box after sign-in. They wait in local storage, not session storage, because a sign-in link opened from an email is a new tab, and that is where the app looks.
- **The hero's pictures stand in real perspective on one floor** (CSS 3D, one image each). The chosen space's piece comes forward because `home.css` reads the radio buttons, so no script moves the pictures. The kitten in front of them is the logo given depth (ADR 0383): a still drawing first, and a small WebGL figure once the page is idle.
- **Screens are photographs of the real components** at the size they are shown, with their own photographs for phones, cropped to a natural break (`Shot`), with their frame's colour all the way round. Their project is a sample cat café, Tumblepaw, designed for this; it replaced the bakery Kiln & Crumb, which stays a template in Build.
- **One film plays by itself:** the lighthouse, silent, in the hero and in its own card (ADR 0384). Under reduced motion or Save-Data it waits. The recorded build, which used to play when it came into view, now opens when it is asked for; `/#film` still opens it.
- **Numbers come from their records:** the recorded security run and the plan catalogue. A new run or trial length changes the page.
- **The header** is 60px on a phone and 72px above, white, with a line under it only once the page has moved. Product is a `<details>` panel, so it opens before scripts load; Escape, a press outside and leaving it with Tab close it.
- **The footer ends with the name across the page and the cat sitting on it.** The owner had a wordmark removed on 2026-11-14 and asked for this one on 2026-12-28.

## Why not the obvious alternatives

- **Make `--canvas` white everywhere.** The other pages weren't to change, and the installed app's theme colour is tied to it.
- **A 3D scene for the whole hero.** It would need its own still for phones, and would hold back the first paint for something four pictures do. Only the kitten is 3D, and nothing waits for him.
- **Session storage, as the brief said.** It is lost when the sign-in link opens a new tab.
- **A file drop on the last box, as the brief allowed if the product supported it.** Files need an account, so it would have been a dead end.

## Consequences

- The photograph and the lighthouse clip are from Pixabay and credited. The page says neither was made with Farbaek. They should be replaced by real results from Images and Video; the briefs are in `docs/stages/stage-372.md`.
- A change to a screen shown on the homepage needs a new photograph. The `farbaek-page-pictures` skill says how.
- A new public page takes the header and footer as they are, and White Signal for the rest.
