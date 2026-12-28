"use client";

/**
 * Four spaces, one large card each (ADR 0382). From 1024px the chosen card faces you with its neighbours turned away at the
 * sides; below that the cards are a row you swipe, and the tabs follow it. From 1024px the next card
 * turns to the front every few seconds, until someone points at the cards, tabs into them or chooses one. Without scripts the
 * cards are a row at every size (home.css), so none of them is out of reach.
 */
import { createContext, useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { useCalm } from "@/components/ui/calm";

/** How long a card faces you before the next one turns to the front. */
const HOLD = 7_000;
const WIDE = "(min-width: 64rem)";
const subscribeWide = (changed: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

/** Whether the card something sits in is the chosen one: the film plays only then. */
export const ChosenCard = createContext(false);

export interface SpaceCard {
  id: string;
  name: string;
  /** The chosen tab's colour, its space's own. */
  tone: string;
  card: ReactNode;
}

export function SpaceStage({ cards, labelledBy }: { cards: readonly SpaceCard[]; labelledBy: string }) {
  const [at, setAt] = useState(0);
  /** Someone has chosen a card: from then on they do the turning. */
  const [chose, setChose] = useState(false);
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false);
  const row = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  /** The card a tab asked for, while the row is still moving to it: the ones it passes don't count as chosen. */
  const heading = useRef<number | null>(null);

  const choose = useCallback((next: number, focus = false) => {
    setAt(next);
    setChose(true);
    if (focus) tabs.current[next]?.focus();
    const el = row.current;
    const card = el?.children[next] as HTMLElement | undefined;
    if (!el || !card || window.matchMedia(WIDE).matches) return;
    heading.current = next;
    el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, []);

  const stage = useRef<HTMLDivElement>(null);
  const calm = useCalm();
  useEffect(() => {
    const el = stage.current;
    if (!el || !wide || chose || calm || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let seen = false;
    const watch = new IntersectionObserver(([entry]) => {
      seen = Boolean(entry?.isIntersecting);
    }, { threshold: 0.6 });
    watch.observe(el);
    const timer = window.setInterval(() => {
      if (seen && !document.hidden && !el.matches(":hover, :focus-within")) setAt((n) => (n + 1) % cards.length);
    }, HOLD);
    return () => {
      watch.disconnect();
      window.clearInterval(timer);
    };
  }, [wide, chose, calm, cards.length]);

  // Swiping: the card nearest the middle is the chosen one.
  useEffect(() => {
    const el = row.current;
    if (!el || wide) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const middle = el.scrollLeft + el.clientWidth / 2;
      let nearest = 0;
      let best = Infinity;
      [...el.children].forEach((c, i) => {
        const card = c as HTMLElement;
        const away = Math.abs(card.offsetLeft + card.offsetWidth / 2 - middle);
        if (away < best) {
          best = away;
          nearest = i;
        }
      });
      if (heading.current !== null && heading.current !== nearest) return;
      heading.current = null;
      setAt(nearest);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(read);
    };
    const taken = () => {
      heading.current = null;
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("pointerdown", taken, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("pointerdown", taken);
    };
  }, [wide]);

  const onKey = (e: KeyboardEvent) => {
    const last = cards.length - 1;
    const next = e.key === "ArrowRight" ? (at === last ? 0 : at + 1) : e.key === "ArrowLeft" ? (at === 0 ? last : at - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : null;
    if (next === null) return;
    e.preventDefault();
    choose(next, true);
  };

  return (
    <div ref={stage}>
      <div role="tablist" aria-labelledby={labelledBy} onKeyDown={onKey} className="home-tabs mx-auto grid w-[min(100%-2.5rem,30rem)] grid-cols-4 rounded-full bg-surface-raised p-1.5">
        {cards.map((c, i) => (
          <button
            key={c.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`space-tab-${c.id}`}
            aria-selected={i === at}
            aria-controls={`space-card-${c.id}`}
            tabIndex={i === at ? 0 : -1}
            onClick={() => choose(i)}
            className={`min-h-11 rounded-full px-2 text-base font-semibold transition-[background-color,color,transform] duration-200 active:scale-[0.97] md:min-h-12 ${i === at ? `${c.tone} text-media-on` : "text-ink-2 hover:text-ink"}`}
          >
            {c.name}
          </button>
        ))}
      </div>
      <div ref={row} className="home-spaces mt-8 md:mt-12">
        {cards.map((c, i) => {
          const away = ((i - at + cards.length + 1) % cards.length) - 1;
          return (
            // Beside the chosen card, the next and the last one can be pressed to bring them forward; the tabs do the same from the keyboard.
            <div key={c.id} className="home-space" data-away={away} onClick={wide && away !== 0 ? () => choose(i) : undefined}>
              <div role="tabpanel" id={`space-card-${c.id}`} aria-labelledby={`space-tab-${c.id}`} inert={wide && away !== 0} className="h-full">
                <ChosenCard value={i === at}>{c.card}</ChosenCard>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
