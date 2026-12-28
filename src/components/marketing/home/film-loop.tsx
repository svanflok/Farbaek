"use client";

import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useCalm } from "@/components/ui/calm";
import { ChosenCard } from "./space-stage";

/** Once the page has loaded and has nothing better to do, so a film never slows the first screen. */
function whenQuiet(go: () => void) {
  let off = false;
  const later = () => {
    const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 300));
    idle(() => {
      if (!off) go();
    }, { timeout: 2500 });
  };
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later, { once: true });
  return () => {
    off = true;
    window.removeEventListener("load", later);
  };
}

/**
 * A short silent film that plays over and over while it is on screen, and in a card only while that card is the chosen one.
 * The file isn't asked for until then. Its pause button is out of sight until the keyboard reaches it. With reduced motion or
 * Save-Data on, or on a phone that refuses, the film waits and the button is there to be seen. `bare` is a film with no
 * button of its own: a piece of the hero, which the page's own pause stops.
 */
export function FilmLoop({ src, still, bare = false, className = "" }: { src: string; still: ReactNode; bare?: boolean; className?: string }) {
  const chosen = useContext(ChosenCard) || bare;
  const calm = useCalm();
  const video = useRef<HTMLVideoElement>(null);
  const [seen, setSeen] = useState(false);
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  /** It won't start by itself on this device. */
  const [waits, setWaits] = useState(false);
  /** What the person pressed, which outranks everything below. */
  const [asked, setAsked] = useState<"play" | "pause" | null>(null);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const watch = new IntersectionObserver(([entry]) => setSeen(Boolean(entry?.isIntersecting)), { threshold: 0.5 });
    watch.observe(el);
    const cancel = whenQuiet(() => {
      setWaits(window.matchMedia("(prefers-reduced-motion: reduce)").matches || Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData));
      setReady(true);
    });
    return () => {
      watch.disconnect();
      cancel();
    };
  }, []);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (!(ready && chosen && seen && asked !== "pause" && (asked === "play" || (!waits && !calm)))) {
      el.pause();
      return;
    }
    if (!el.src) el.src = src;
    // Refused (a phone saving power, say): the still picture stays, and the button plays it.
    el.play().catch((e: DOMException) => {
      if (e.name === "NotAllowedError") setWaits(true);
    });
  }, [ready, chosen, seen, asked, waits, calm, src]);

  return (
    <>
      {still}
      <video ref={video} muted loop playsInline preload="none" aria-hidden tabIndex={-1} onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} className={`absolute inset-0 size-full object-cover ${playing || asked === "pause" || calm ? "" : "opacity-0"} ${className}`} />
      {bare ? null : (
        <button
          type="button"
          onClick={() => setAsked(playing ? "pause" : "play")}
          aria-label={playing ? "Pause the film" : "Play the film"}
          className={`${waits ? "" : "home-hidden-button"} absolute right-4 top-4 inline-flex size-12 items-center justify-center rounded-full bg-white text-media transition-transform duration-150 active:scale-[0.97] md:right-6 md:top-6`}
        >
          {playing ? <PauseIcon size={20} weight="fill" aria-hidden /> : <PlayIcon size={20} weight="fill" aria-hidden />}
        </button>
      )}
    </>
  );
}
