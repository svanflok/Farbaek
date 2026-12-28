# Stage 372: a white homepage, a new logo and a kitten that moves

The owner (2026-12-28): redesign the homepage so it feels like netlify.com's "but better", on pure white; use Pixabay or Pexels for pictures and replace the unprofessional ones across the platform; use the new kitten as the logo, remove the old one, and give it movement and 3D.

The design, its criticism and what changed are in [DESIGN.md](../../DESIGN.md). The pictures' makers are in [MEDIA-CREDITS.md](../../MEDIA-CREDITS.md). The decisions are [ADR 0382](../adr/0382-the-homepage-shows-finished-work-on-white.md) (the homepage), [ADR 0383](../adr/0383-the-logo-is-the-kitten-and-he-moves.md) (the logo), [ADR 0384](../adr/0384-the-homepage-plays-again-and-its-pause-is-the-keyboards.md) (how it moves) and [ADR 0385](../adr/0385-words-are-never-blue.md) (no blue words). The work is on the branch `home-redesign`, pushed on the owner's word and not merged.

## What is built

| The brief asked for | What there is |
| --- | --- |
| Netlify studied first | Its homepage opened at desktop and phone sizes: its sections, what starts each movement and how long it takes, what makes it feel premium and where it is weak, all in DESIGN.md |
| A first screen that does something | A headline, a box that works before sign-in, and the kitten in front of four pieces of finished work. Choose a space and its piece comes forward |
| The product shown | One sentence becomes a live site in three large rows, each a short story told over photographs of Farbaek's own screens: the sentence is typed and the plan appears, the checks pass, the site goes live. The four spaces are a stage of cards that turn in 3D; the recorded build opens when asked for |
| Real facts only | The numbers come from the recorded security run and the plan catalogue. No customers, reviews or speed claims |
| A better sample than Kiln & Crumb | Tumblepaw, a cat café that doesn't exist, with a site designed for this and stock photographs of cats. It is the sample on the homepage and in every recorded film. The bakery stays a template in Build |
| Movement that repeats, and no pause button | Every scene and film starts again while it is on screen. The pause is out of sight until the keyboard reaches it |
| No blue words | Links, leads, status words and film headlines are black, or white in the dark look, across the site and the app. A link has a line under it; a status keeps its colour in its icon. The films stand on plain white |
| Pure white | `#FFFFFF` from the header to the footer. Colour is only in the work shown |
| Menus and footer | A Product panel, a full-height phone menu, and a footer that ends with the name across the page and the kitten sitting on it |
| Better pictures | A photograph and a film from Pixabay on the homepage. On `/build`, the drawn bag, headphones and film stills are photographs now, and the headphones' backdrop changes colour |
| The new logo | Traced into curves from the owner's image, sharp at every size, in both looks, in every icon for the web, Windows, Android and iPhone. The old artwork is gone |
| Animation and 3D | The logo given a body. He looks where a person points, types or chooses, hops when pressed, and turns round every nine seconds |
| A page that starts quickly on a phone | The first screen asks for its words, font and largest picture before the other pictures, and the kitten's 3D starts in small steps once the page is quiet |
| Nothing in the way of the first screen | The cookie notice stands in the corner on a phone held sideways, no longer touches Send on the smallest phones, and is not shown where scripts are off |

The build icon is a cube on every public page: the owner had turned the hammer down (2026-11-26). Records on dark panels are white; the code people work on in Chat and the editor keeps its colours.

## Verified

On a production build of the branch, on this PC, with the sample workspace.

- **Tests.** The whole suite in two halves: 7,440 passed, 20 skipped. One test, the walk through every browser file's imports, ran out of its five seconds while both halves ran together; it takes three alone. It has thirty now, and passed with the 537 tests of the design rules and the components after the last edits. Type check and lint are clean.
- **Looked at,** one screenful at a time: 375, 768, 1024, 1440 and 1920px, light and dark, reduced motion, and with scripts off. The first screen also at 320, 390 and on phones held sideways: the headline, the box and Send are clear of the cookie notice on all of them.
- **`qa:responsive`.** The homepage at sixteen screens with its menus open, eleven other public pages at the same sizes, and every page of the app on a phone and a desktop: no sideways scroll, nothing cut off, no console errors, no small targets. The audit now opens the Product panel, skips what a closed menu holds, and knows the homepage speaks a little larger. It found one thing outside this work: on a 375px phone, two buttons of Survey Studio's assistant have tap areas that overlap their neighbours by a few pixels.
- **`qa:a11y`.** 162 page views, no findings.
- **By hand and by script:** the Product panel and tabs by keyboard; the hero's box sends a signed-out person to sign in for the space they chose, and never sends the words with them; the recorded build opens; one question open at a time.
- **Speed on a phone.** `qa:vitals`: largest paint 1.46 s, total blocking 68 ms, no layout shift. Lighthouse's phone profile, median of three: performance 86, accessibility 100, best practices 100; its estimate of the largest paint is 3.8 s, and 2.3 to 2.4 s when the slow phone is really applied. The live homepage scores 66 the same way. Desktop: 98. Lighthouse marks SEO 69 only because a local build tells search engines to stay away.
- **Blue words.** A scan of nineteen public and signed-in pages found one, in the code sample on `/proof`. It is white now, and the scan is clean.

## What differs from the brief

- **The pause button is hidden from a mouse and a finger,** as asked. An earlier rule in the brief wanted one on every moving picture, and so does WCAG 2.2.2. A keyboard, a screen reader and the device's own reduce-motion setting still stop everything (ADR 0384).
- **Tumblepaw's site was designed by hand.** Farbaek's Build didn't make it, and the page calls it a sample. A real one can replace it when the owner says to run a build.
- **Typed words wait in local storage, not session storage.** A sign-in link opened from an email is a new tab, and session storage would lose them.
- **No file drop on the last box.** Files need an account, so it would have been a dead end.
- **The back pieces in the hero hold text under 14px.** They are pictures behind the front piece; the chosen one comes forward at a readable size.
- **More than the homepage changed,** because later messages the same day asked for it: `/build`'s showroom, the logo everywhere, every icon, the films, and blue words on every page of the web.
- **The wordmark is back in the footer.** The owner had one removed on 2026-11-14.

## Pictures still to replace

The macarons and the lighthouse are credited stock, and the page says neither was made with Farbaek. Real results from the studios should take their place:

- **Images:** "Two heart macarons and a pink flower on a white plate, soft light", at 4:5 and 16:10.
- **Video:** "A slow push-in on a lighthouse at dawn as waves roll against the rocks", 16:9, at least nine seconds, no sound.

## Not verified

- **Lighthouse's 95 and a largest paint under 2 seconds.** The project's own phone test is under it; Lighthouse's is not. What is left is mostly the framework's own scripts and the app's one stylesheet, which every page shares.
- **On a real iPhone or Android phone.** Phone sizes were checked in Chrome with touch and a phone's screen.
- **The new icons in the app stores.** They arrive with each app's next version.
- **On production.** Nothing was merged, and only a merge puts it live.

## Next

- The owner looks at `http://localhost:3030` and the branch, and merges when they are happy with it.
