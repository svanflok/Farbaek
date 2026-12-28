# ADR 0384: The homepage's scenes play again, and its pause is the keyboard's

- **Status:** accepted (stage 372, 2026-12-28)
- **Builds on:** ADR 0382 (the homepage), ADR 0383 (the kitten), ADR 0052 (film and 3D on phones), ADR 0172 (the motion budget, which is for the signed-in app).

## Context

The owner asked for the homepage to move the way netlify.com's does: the hero built in front of you, each product row telling a short story, words lighting up, cards turning in 3D. The first version had a round pause button in the hero and played each story once. On 2026-12-28 the owner asked for the button to go and for the pictures and films to play over and over.

## Decision

- **A story is a photograph with covers over it.** `Scene` marks its box `set`, `play` or `rest`, and CSS does the rest: covers lift off the parts of a real screen in the order they are written, a sentence is typed, a screen stands up. Only transform and opacity move. The page is sent with the last frame showing, so without scripts, or with reduced motion, nothing is missing.
- **A story starts again while someone is looking at it.** It holds its last frame for at least four seconds, fades for a third of a second and plays again. Off screen it stops. The footer's name rises once.
- **The hero never stops gently moving:** each piece drifts on its own slow time, the lighthouse film plays in its frame, and the kitten turns round every nine seconds, but not while someone is writing. Off screen all of it stops.
- **The film loops without a jump.** Its last second dissolves into its first. The hero has its own small copy (0.3 MB), asked for only when the page has loaded and is idle, so it can't slow the first screen.
- **On a wide screen the cards turn by themselves** every seven seconds, until someone points at them, tabs into them or chooses one. On a phone the person does the swiping.
- **The pause button is out of sight until the keyboard reaches it.** One press stills everything that moves by itself on the page. A film that won't start by itself (reduced motion, Save-Data, a phone saving power) shows its play button to everyone.

## What this costs

WCAG 2.2.2 asks for a way to pause anything that moves for more than five seconds. A keyboard or a screen reader has one, and a device set to reduce motion starts none of it, but someone with only a mouse or a finger can't see a button. That was the owner's choice, made after seeing it. If it has to change back, take `home-hidden-button` off the two buttons.

## Consequences

- A photograph that changes needs its covers measured again (`PLAN`, `STEPS`, `CHECKS` in `build-story.tsx`, in percent of the photograph).
- `story.test.ts` holds the typed sentence to the sample project's own.
- Anything new on the page that moves by itself reads `useCalm` or `isCalm`, and stops off screen.
