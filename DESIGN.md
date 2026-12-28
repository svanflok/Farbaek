# Farbaek home page: design plan

This is the plan for `/`, and for the header and footer it shares with the other public pages. The rest of Farbaek keeps White Signal (ADR 0008) and Dark (ADR 0227); this file adds to them and never replaces them. The decisions are recorded in ADR 0382 and ADR 0384.

## 1. What was studied

netlify.com, opened on 28 December 2026 at 1564 x 784 and 375 x 812.

**Why it feels premium.** One idea fills each screen. Headings are very large and tight (80px and 60px on a desktop) with wide margins. The product is shown big, cropped by a coloured frame, so it reads as an object and not as a diagram. Rows change sides. One tabbed showcase is much larger than anything near it. A working prompt box comes near the end.

**Where it is weak.** The prompt box is not in the hero. On a phone the art sits above the headline and pushes the button down. Unlit words in the big quotes are too pale. Labels go below 12px. Counters pass through wrong numbers. A floating button covers content. Frames are empty until you scroll. The page is grey, so white cards do the separating.

**Its sections, in order (1440px):** sticky header with menu panels; hero with a heading and one collage; three rows that change sides (make, share, run); one long quote; a carousel of customers' cards; figures; two links; a prompt box; a footer that ends in the name.

**How it moves.** Measured in the page's own styles and running animations. It uses CSS and the browser's own animations, with no animation library, film or canvas.

| Where | What starts it | What happens | Time |
|---|---|---|---|
| Hero collage | loading | pieces bob for ever; glows fade and drift | loops of 2.4 to 4s, glows 26 to 32s |
| Make row | on screen | a prompt types itself, then a site is built | 60ms a letter, 400ms |
| Share row | on screen | a pill goes from running to published, the app slides in | 300ms, 800ms |
| Run row | on screen | bars fill | 1.2s |
| Frames | always | their gradients drift and cross-fade | 20 to 26s |
| Quote | scrolling | words darken one by one, then a sweep | 450ms a word, 1.6s |
| Figures | on screen | numbers rise and fade in, labels follow | 800ms, 600ms |
| Cards | hover, arrows | lift, and corners change | 500 to 600ms |
| Menus, buttons | hover, press | colour and opacity | 100 to 300ms |

**What we take:** scale, rhythm, cropping, alternation. **What we leave:** its art, colours, typeface, words, logos and tile layouts.

## 2. Direction

Farbaek does the work and shows it to you. So the page shows finished work, large, on plain white paper, with the cat sitting among it as if it had just been put down. White is the room. The work is the only colour in it.

One bold thing: the hero's four standing pieces with real depth. Everything else is quiet.

## 3. Tokens

| Role | Token | Light | Dark |
|---|---|---|---|
| Page, header, footer | `page` | `#ffffff` | `#0f1013` |
| Headings, main button | `ink`, `primary` | `#121317` | `#eceef2` |
| Supporting text | `ink-2` | `#474c56` | `#b9bec8` |
| Small notes | `ink-3` | `#636975` | `#9198a4` |
| Dividers | `line` | `#e4e7ec` | `#262a31` |
| Hover, tab track | `surface-raised` | `#f2f4f7` | `#1e2127` |
| Frame: Chat | `media-chat` | `#2450f0` | same |
| Frame: Images | `media-images` | `#c81e5b` | same |
| Frame: Video | `media-video` | `#0b7285` | same |
| Frame: Build | `media-build` | `#0b7a4b` | same |

The four frame colours are the repo's own space colours. They are media tokens, the same day and night, because white text and pictures sit on them. Each one always means its own space, and none is ever a section background.

**Type.** Geist only, weight 600 for headings.

| Role | Size | Line | Tracking |
|---|---|---|---|
| H1 | `clamp(2.625rem, 5.2vw, 5rem)` | 1.0 | -0.04em |
| H2 | `clamp(2.125rem, 4vw, 3.75rem)` | 1.02 | -0.04em |
| H3 | `clamp(1.5rem, 2vw, 2rem)` | 1.1 | -0.02em |
| Lead | `clamp(1.0625rem, 1.3vw, 1.25rem)` | 1.5 | 0 |
| Body | 1rem | 1.5 | 0 |
| Small | 0.875rem | 1.45 | 0 |

Nothing the page says is under 14px, and each product screen in a frame was photographed at the size it is shown, with a second photograph for phones. The pieces at the back of the hero are smaller, as things further away are; what they show is said in their alt text.

**Space.** 1312px of content, 20 / 32 / 48px at the sides, 72 / 112 / 144px between sections.
**Shape.** Frames 28px, cards and the prompt box 20px, buttons round. Inner radius = outer radius less padding.
**Depth.** One raised shadow, `0 1px 2px rgb(18 19 23 / .06), 0 12px 32px -12px rgb(18 19 23 / .14)`, only on what sits above the page. The hero's pieces also rest on a contact shadow.

## 4. The page

```
desktop                                          phone
+--------------------------------------------+   +------------------+
| cat Farbaek   Product Pricing Security  [ ] |   | cat Farbaek  [ ]=|
+--------------------------------------------+   +------------------+
| Ask, create and       ____  __________     |   | Ask, create and  |
| build with           |pic |[ website  ]    |   | build with       |
| Farbaek AI.          |____|__________|_    |   | Farbaek AI.      |
| lead                   [ answer ] |film|   |   | [ prompt     ^ ] |
| [ prompt box      ^ ]  [________]cat___|   |   | Chat Img Vid Bld |
| (Chat)(Images)(Video)(Build)               |   | the four pieces  |
+--------------------------------------------+   +------------------+
```

1. **Hero.** Words left, work right. The chips are radio buttons, so arrow keys work and the art follows with CSS alone. On a phone: headline, box, then art.
2. **Models line.** One sentence.
3. **From one sentence to a live site.** Heading left, button right. Three rows change sides; each frame holds real screens, with its colour all the way round: a plan with its approval across its lower edge, a score in front of the steps that led to it, a live site behind its publish panel. Each tells its part of one story, and starts again while it is watched.
4. **Statement.** Centred. Words go from two thirds to full ink as they are scrolled past; where a browser can't tie that to scrolling they are simply there.
5. **Four spaces.** Tabs over one very large card, with its neighbours turned away in 3D and their words hidden, so none is cut through. Images and Video are the picture itself; Chat and Build are screens on their colour. Below 1024px, and without scripts, the cards are a row to swipe.
6. **Numbers.** A ledger, not tiles: figure left, sentence right, hairlines between.
7. **Two ways to start.** Two large cards, words above, sites standing in 3D and running off the foot: one site on two screens for one person, three sites for a studio.
8. **Common questions.** Heading stays left while the rows open one at a time.
9. **Last box.** The same box as the hero, on empty white.
10. **Footer.** Links, contact, legal, appearance, then the name across the page with the cat sitting on the a and the e, between the b and the k.

## 5. Motion

| What | How | Time |
|---|---|---|
| Hero pieces arrive | the cat is there; the site drops in from the back, the picture and film swing in from the sides, the answer comes up from the front, 90ms apart; the words never move | 1.3s in all |
| Hero pieces, after | each drifts on its own slow time; the film plays; the cat turns round every 9s | loops of 5 to 7s |
| Choosing a space | pieces trade places | 450ms, can be interrupted |
| Hero follows a mouse | up to 4 degrees, fine pointers only | 300ms |
| The box's examples | the next one while it is empty; they stop when it is used | every 4s |
| Describe it | the sentence is typed and sent, the plan stands up and fills in, its two buttons arrive | 4s, again every 10s |
| Check it | the steps come in, the score stands up in front, its checks tick | 3.7s, again every 9.5s |
| Publish it | Publish is pressed, Live appears, the panel makes room and the site stands up | 2.5s, again every 8.5s |
| Statement | words light up one by one | follows the scroll |
| Four spaces | cards turn in 3D; swiped on a phone, by themselves on a wide screen until someone takes over | 600ms, every 7s |
| Two ways to start | sites spread and lift under a mouse | 500ms |
| Footer | the letters rise in turn, the cat lands on them and turns round | 1.4s |
| Menus, tabs, buttons | transform and opacity | 150 to 250ms |

Only `transform` and `opacity` move. Under reduced motion everything is already in place and nothing starts. Whatever moves by itself stops off screen. The button that pauses it all is out of sight until the keyboard reaches it, at the owner's request (ADR 0384). The recorded build plays when someone asks for it.

## 6. What the first version of this plan got wrong

| First idea | Problem | Now |
|---|---|---|
| Centred H2 over every section | Netlify's rhythm, and everyone else's | Headings start left; only the statement and the last box are centred |
| Three stat tiles | The template answer | A ledger read like a sentence |
| Four matching tab cards | Same card, four colours | Two are full pictures, two are screens on colour |
| Pale green panels behind screens | Pastel wash, against the brief | One solid Build green |
| Screens shrunk to fit | Text falls to 8px, as on Netlify | Photographed at size, cropped by the frame, retaken for phones |
| Pieces floating in the air | Floating cards are everywhere | They stand on a floor and cast a shadow, with the cat in front |
| A cup drawn on this computer | Skilful, but a render beside real photographs looks like one | A real photograph, credited |
| A flat cat on the floor | The one flat thing in a picture with depth | The logo given a body, that looks at what you do |
| Art behind the box on phones | Pushes the box down | Words, box, then art |
| A dark last section for drama | Not white | White, with room |
| Screens running off the frame's edge | White on white: the frame lost its corner | Cropped at a natural break, colour all round |
| Two ways to start as loose pictures over words | The weakest part of the page | Two large coloured cards |
| Stories that play once | Missed by anyone who looks up late | They start again |

## 7. Honest pictures

- The plan, steps, score, publish panel and answer are photographs of Farbaek's own components with its sample project, Tumblepaw, a cat café that doesn't exist. Its site was designed for this page and is labelled a sample; its cats are stock photographs. The other websites are Farbaek's own templates.
- The macarons are a photograph by guvo59 and the lighthouse a clip by SkyScapeDrone cut to nine seconds, both from Pixabay (`MEDIA-CREDITS.md`). Neither is output of the Images or Video studios, and the page says so beside them. They stand in until real ones exist; the briefs are in the stage note.
- Left out because `/build` does not mark them as working: desktop app, phone approvals, moving projects, launching to Vercel or Netlify, own domain.
- Left out because nothing supports it: dropping a file on the last box. File upload needs an account.
