# ADR 0385: Words are never blue

- **Status:** accepted (stage 372, 2026-12-28)
- **Changes:** ADR 0008 (White Signal: links and leads in signal blue) and ADR 0183 (a status in one colour, words included). **Builds on:** ADR 0227 (two looks), ADR 0286 (a quiet label whose mark carries the meaning).

## Context

The owner, looking at a film's headline with one word in blue: "no blue colour text", then "every blue colour text should be white or black, make it suitable as the place". Blue was used for links, for the word a headline leaned on, for the words of a status and for small leads such as "Your turn": 279 places on the web.

## Decision

- **Words are the colour of the page's ink:** near-black in the light look, near-white in the dark one and on a dark frame. White on the white pages themselves can't be read, so "white" is where the ground is dark.
- **It is one setting.** `--text-color-accent` in `globals.css` makes `text-accent` the ink. The name stays, and marks a link or a lead: changing it back, or giving links a look of their own, is one line.
- **A link has a line under it.** Colour told a link from the words round it, so a link, a text button and a disclosure in `text-accent` are underlined softly, and fully when pointed at. A card's or a row's title that turned blue under the pointer is underlined instead.
- **A status keeps its colour in its mark.** "Waiting for approval", "Waiting", "Working" and "Info" have plain words, a coloured icon and their border, as "Verified" has had since ADR 0286.
- **The films' headlines are one colour, on a plain white stage.** The blue and cyan light behind the windows is gone.

## What stays blue

- Marks and shapes: a status icon, the ring round the control the keyboard is on, a progress bar, a count, the agent's drawing (`text-(--accent)`), guides on a survey sheet.
- Code that people work on. A keyword's colour is how they read it, in Chat's answers and in the editor. A record shown on a dark panel (a ProofPack on `/proof`, a sandbox's output) is white.
- The iPhone, Android and Windows apps, until their next release changes them.

## Consequences

- `tests/design/blue-words.test.ts` holds the setting, the underline and the places a status colour may appear.
- A new link in a sentence uses `text-accent` and gets both. A drawing that is meant to be blue says so with `text-(--accent)`.
