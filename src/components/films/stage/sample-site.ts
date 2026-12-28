/**
 * The site in Farbaek's films and product pictures: Tumblepaw, a cat café that doesn't exist. A sample, written by hand as a
 * plain website of three files the way a build leaves one, and drawn by Farbaek's own preview builder. The cats are stock
 * photographs from Pixabay (MEDIA-CREDITS.md).
 */
import type { StaticImageData } from "next/image";
import biscuit from "./tumblepaw/biscuit.webp";
import domino from "./tumblepaw/domino.webp";
import misoTall from "./tumblepaw/miso-tall.webp";
import misoWide from "./tumblepaw/miso-wide.webp";
import noodle from "./tumblepaw/noodle.webp";

const paw = `<svg class="paw" viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="5" cy="11" rx="2.3" ry="3" transform="rotate(-24 5 11)"/><ellipse cx="9.3" cy="6.3" rx="2.4" ry="3.3"/><ellipse cx="14.7" cy="6.3" rx="2.4" ry="3.3"/><ellipse cx="19" cy="11" rx="2.3" ry="3" transform="rotate(24 19 11)"/><path d="M12 11.4c3.4 0 6.4 3 6.4 6 0 2-1.5 3.1-3.3 3.1-1.2 0-2-.5-3.1-.5s-1.9.5-3.1.5c-1.8 0-3.3-1.1-3.3-3.1 0-3 3-6 6.4-6Z"/></svg>`;

const CATS = [
  { file: "biscuit", name: "Biscuit", note: "Will sit on your book.", alt: "A ginger and white cat in front of a coral wall" },
  { file: "domino", name: "Domino", note: "Listens to every word.", alt: "A white cat with one black patch in front of a pink wall" },
  { file: "noodle", name: "Noodle", note: "Sits like this all day.", alt: "A striped cat sitting upright like a person" },
];

const MENU: [string, [string, string][]][] = [
  ["Drinks", [["Flat white", "720"], ["Iced matcha", "850"], ["Hot chocolate", "780"]]],
  ["Breakfast", [["Egg hopper and sambol", "690"], ["Banana pancakes", "980"], ["Cheese toast", "640"]]],
  ["Cakes", [["Strawberry milk cake", "760"], ["Paw print cookies", "420"], ["Lemon loaf", "560"]]],
];

const INDEX = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Tumblepaw, a cat café in Kandy</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bagel+Fat+One&amp;family=Figtree:wght@500;600;700&amp;display=block" />
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <header class="hero">
      <picture>
        <source media="(min-aspect-ratio: 1/1), (min-width: 760px)" srcset="pictures/miso-wide.webp" />
        <img class="hero__cat" src="pictures/miso-tall.webp" alt="Miso, a tabby cat with a white chest, looking up in front of a pink wall" />
      </picture>
      <nav class="bar">
        <a class="name" href="#top">${paw}Tumblepaw</a>
        <span class="links"><a href="#cats">Cats</a><a href="#menu">Menu</a><a href="#visit">Visit</a></span>
        <a class="button button--small button--book" href="#visit">Book a table</a>
        <a class="button button--small button--white button--menu" href="#menu">Menu</a>
      </nav>
      <div class="hero__words">
        <h1>Coffee is better with cats.</h1>
        <p>Nine friendly cats, good coffee and no hurry, by the lake in Kandy.</p>
        <p class="hero__go"><a class="button" href="#visit">Book a table</a><a class="button button--white" href="#cats">Meet the cats</a></p>
      </div>
      <p class="sticker">
        <svg viewBox="0 0 200 200" aria-hidden="true"><path d="M100 4l17 15 21-9 11 20 23-1 3 23 21 9-5 22 16 17-16 17 5 22-21 9-3 23-23-1-11 20-21-9-17 15-17-15-21 9-11-20-23 1-3-23-21-9 5-22L4 100l16-17-5-22 21-9 3-23 23 1 11-20 21 9z" /></svg>
        <span>Open today<b>8 am<br />to 6 pm</b></span>
      </p>
    </header>
    <main>
      <section id="cats" class="cats">
        <h2>Meet the cats</h2>
        <ul>
${CATS.map((c) => `          <li><img src="pictures/${c.file}.webp" alt="${c.alt}" /><h3>${c.name}</h3><p>${c.note}</p></li>`).join("\n")}
        </ul>
      </section>
      <section id="menu" class="menu">
        <h2>The menu</h2>
        <div>
${MENU.map(([title, items]) => `          <article><h3>${title}</h3><ul>${items.map(([name, price]) => `<li><span>${name}</span><span>Rs. ${price}</span></li>`).join("")}</ul></article>`).join("\n")}
        </div>
      </section>
      <section id="visit" class="visit">
        <h2>Come and say hello</h2>
        <p>Open every day, 8 am to 6 pm. Tables are for an hour and a half, and children are welcome.</p>
        <a class="button" href="mailto:hello@tumblepaw.example">Book a table</a>
      </section>
    </main>
    <script src="script.js"></script>
  </body>
</html>
`;

const STYLES = `:root {
  --plum: #3b0d2a;
  --pink: #f9a3b0;
  --blush: #ffe9ed;
  --butter: #ffe05c;
  --lilac: #e4d7fb;
}
* { box-sizing: border-box; margin: 0; }
html { scroll-behavior: smooth; }
body { font: 500 17px/1.5 Figtree, system-ui, sans-serif; color: var(--plum); background: #fff; }
h1, h2, h3, .name { font-family: "Bagel Fat One", Figtree, sans-serif; font-weight: 400; line-height: 0.95; letter-spacing: -0.01em; }
a { color: inherit; }
ul { padding: 0; list-style: none; }
.button { display: inline-flex; align-items: center; min-height: 52px; padding: 0 26px; border-radius: 99px; background: var(--plum); color: #fff; font-weight: 700; text-decoration: none; transition: transform 160ms ease; }
.button:hover { transform: translateY(-2px); }
.button--small { min-height: 44px; padding: 0 20px; font-size: 15px; }
.button--white { background: #fff; color: var(--plum); }

.hero { position: relative; min-height: 100svh; overflow: hidden; background: var(--pink); display: flex; flex-direction: column; }
.hero__cat { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 100% 100%; }
.bar { position: relative; display: flex; align-items: center; gap: 28px; padding: 18px 24px; }
.name { display: inline-flex; align-items: center; gap: 8px; font-size: 25px; text-decoration: none; }
.paw { width: 26px; fill: currentColor; }
.links { display: none; gap: 24px; font-weight: 600; }
.links a { text-decoration: none; }
.bar .button { margin-left: auto; }
.hero__words { padding: 14px 24px; }
.hero__words > :not(.hero__go) { position: relative; }
h1 { font-size: 3.7rem; max-width: 6.2em; text-wrap: balance; }
.hero__words > p { margin-top: 16px; max-width: 13.5em; font-size: 18px; line-height: 1.35; }
.hero .hero__go { position: absolute; left: 24px; right: 24px; bottom: 24px; max-width: none; }
.hero__go .button { width: 100%; justify-content: center; }
.hero__go .button--white, .button--book { display: none; }
.sticker { position: absolute; left: 20px; bottom: 96px; width: 142px; height: 142px; display: grid; place-items: center; transform: rotate(-9deg); }
.sticker svg { position: absolute; inset: 0; fill: var(--butter); animation: turn 40s linear infinite; }
.sticker span { position: relative; text-align: center; font-weight: 700; font-size: 14px; line-height: 1.15; }
.sticker b { display: block; margin-top: 4px; font: 400 21px/1 "Bagel Fat One", sans-serif; max-width: 5em; }

.cats, .menu, .visit { padding: 72px 24px; }
h2 { font-size: clamp(2.6rem, 7vw, 4.8rem); }
.cats ul { display: grid; gap: 28px 20px; margin-top: 32px; }
.cats img { display: block; width: 100%; aspect-ratio: 9 / 8; object-fit: cover; border-radius: 32px; }
.cats h3 { margin-top: 16px; font-size: 28px; }
.menu { background: var(--lilac); }
.menu div { display: grid; gap: 40px 48px; margin-top: 32px; }
.menu h3 { font-size: 28px; }
.menu li { display: flex; justify-content: space-between; gap: 16px; padding: 12px 0; border-bottom: 2px solid rgb(59 13 42 / 0.14); font-weight: 600; }
.visit { background: var(--butter); text-align: center; }
.visit p { max-width: 30em; margin: 20px auto 28px; font-size: 19px; }

@media (min-aspect-ratio: 1/1), (min-width: 760px) {
  .button--book { display: inline-flex; }
  .button--menu { display: none; }
  .bar { padding: 22px 36px; }
  .hero__words { position: relative; margin-block: auto; padding: 0 36px 34px; }
  h1 { font-size: clamp(2.7rem, 10.2vw, 7.5rem); }
  .hero__words > p { margin-top: 20px; max-width: 19em; }
  .hero .hero__go { position: static; display: flex; flex-wrap: wrap; gap: 10px; max-width: none; }
  .hero__go .button { width: auto; }
  .hero__go .button--white { display: inline-flex; }
  .sticker { left: auto; right: 43.5%; bottom: 26px; width: 140px; height: 140px; }
}
@media (min-aspect-ratio: 1/1) and (max-width: 699px) {
  .bar { padding: 16px 26px; }
  .button--small { min-height: 38px; padding: 0 16px; font-size: 14px; }
  .hero__words { padding: 0 26px 26px; }
  h1 { font-size: 8.7vw; }
  .hero__words > p { margin-top: 12px; max-width: 11.5em; font-size: 16px; }
  .hero .hero__go .button--white { display: none; }
  .button { min-height: 44px; }
  .sticker { right: 40%; bottom: 14px; width: 112px; height: 112px; }
  .sticker span { font-size: 11px; }
  .sticker b { font-size: 16px; }
}
@media (max-aspect-ratio: 1/1) and (max-width: 759px) and (max-height: 640px) {
  h1 { font-size: min(2.12rem, 9.8vw); max-width: 8.6em; }
  .hero__words { padding-top: 2px; }
  .hero__words > p:first-of-type { display: none; }
  .sticker { bottom: 84px; width: 104px; height: 104px; }
  .sticker span { font-size: 10px; }
  .sticker b { font-size: 15px; }
}
@media (max-aspect-ratio: 1/1) and (min-width: 400px) and (max-width: 759px) and (max-height: 640px) {
  h1 { font-size: 2.4rem; max-width: 6.2em; }
}
@media (min-aspect-ratio: 1/1) and (min-width: 700px) and (max-width: 959px) {
  .sticker { right: 34%; }
}
@media (min-width: 700px) {
  .links { display: inline-flex; }
  .cats, .menu, .visit { padding: 96px 36px; }
  .cats ul, .menu div { grid-template-columns: repeat(3, 1fr); }
}
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .sticker svg { animation: none; }
}
@keyframes turn { to { transform: rotate(1turn); } }
`;

const SCRIPT = `// The booking buttons open an email with the subject written in.
for (const link of document.querySelectorAll('a[href^="mailto:"]')) link.href += "?subject=" + encodeURIComponent("A table at Tumblepaw");
`;

/** The sentence it starts from, in the films and in the homepage's first story. */
export const SITE_PROMPT = "A site for Tumblepaw, our cat café in Kandy, with the cats, the menu and opening hours.";

export const SITE_FILES: Record<string, string> = { "index.html": INDEX, "styles.css": STYLES, "script.js": SCRIPT };

/** Its photographs, by the path the site links them at. */
export const SITE_PICTURES: Record<string, StaticImageData> = {
  "pictures/miso-wide.webp": misoWide,
  "pictures/miso-tall.webp": misoTall,
  "pictures/biscuit.webp": biscuit,
  "pictures/domino.webp": domino,
  "pictures/noodle.webp": noodle,
};
