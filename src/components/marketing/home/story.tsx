import { ArrowUpIcon } from "@phosphor-icons/react/ssr";
import type { CSSProperties } from "react";

const ms = (n: number) => `${n}ms`;

/** A stretch of a photograph, in percent of it: top, height, and the sides when it isn't the whole width. */
export type Band = readonly [top: number, height: number, left?: number, width?: number];

/**
 * White covers over a photograph of a screen, lifted one after another as its scene plays, so its lines seem to be written in
 * turn. They exist only while a scene does (home.css): anywhere else the photograph is simply there.
 */
export function Covers({ bands, from, gap, className = "" }: { bands: readonly Band[]; /** When the first lifts, in milliseconds. */ from: number; gap: number; className?: string }) {
  return (
    <span aria-hidden className={`story-covers ${className}`}>
      {bands.map(([top, height, left = 0, width = 100], i) => (
        <span key={i} style={{ top: `${top}%`, height: `${height}%`, left: `${left}%`, width: `${width}%`, "--at": ms(from + i * gap) } as CSSProperties} />
      ))}
    </span>
  );
}

/** The sentence the sample project starts from (SITE_PROMPT in the film stage; story.test.ts holds them together), broken where it breaks on a phone. */
export const LINES = ["A site for Tumblepaw, our cat", "café in Kandy, with the cats,", "the menu and opening hours."];
const PER_LETTER = 17;
const START = 250;

/** A box in which that sentence is typed and sent, and which then makes room for the plan. Only ever seen while its scene plays. */
export function TypedBox() {
  return (
    <span aria-hidden className="story-only story-box home-panel rounded-md bg-white p-3 pl-5 md:p-4 md:pl-8">
      <span className="pt-3 text-lg leading-relaxed text-media md:pt-4 md:text-[1.75rem] md:leading-snug">
        {LINES.map((line, i) => {
          const time = line.length * PER_LETTER;
          const from = START + LINES.slice(0, i).join("").length * PER_LETTER;
          return (
            <span key={line} className="story-line" style={{ "--at": ms(from), "--time": ms(time), "--letters": line.length } as CSSProperties}>
              {line}
              <span className="story-line-cover">
                <span className="story-caret" />
              </span>
            </span>
          );
        })}
      </span>
      <span className="story-send inline-flex size-12 shrink-0 items-center justify-center self-end rounded-full bg-media text-media-on">
        <ArrowUpIcon size={20} weight="bold" />
      </span>
    </span>
  );
}
