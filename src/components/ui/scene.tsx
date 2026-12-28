"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { isCalm, onCalm } from "./calm";

/** How long a scene takes to fade before it starts again (home.css, `.story-room`). */
const FADE = 340;

/**
 * A short scene that plays when most of it is on screen (ADR 0384), and with `again`, starts over that many milliseconds
 * later for as long as it is being looked at. The page is sent showing the scene's last frame, so nothing is ever missing:
 * without scripts, with reduced motion, or after the page's pause, that is what stays. Otherwise the scene is set while it is
 * still out of sight (`data-scene="set"`), CSS plays it when it arrives (`"play"`), and before each new start it fades
 * (`"rest"`). Only transform and opacity move.
 */
export function Scene({ children, className, at = 0.45, again }: { children: ReactNode; className?: string; /** How much of it must be on screen. */ at?: number; /** From one start to the next, holding its last frame in between. */ again?: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const early = el.getBoundingClientRect().top < window.innerHeight;
    if (early && !again) return;
    let played = early;
    let seen = false;
    let timer = 0;
    if (!early && !isCalm()) el.dataset.scene = "set";

    const wait = () => {
      window.clearTimeout(timer);
      if (again && seen && !isCalm()) timer = window.setTimeout(rest, again);
    };
    const play = () => {
      played = true;
      el.dataset.scene = "play";
      wait();
    };
    const rest = () => {
      el.dataset.scene = "rest";
      timer = window.setTimeout(play, FADE);
    };
    const watch = new IntersectionObserver(
      ([entry]) => {
        const now = (entry?.intersectionRatio ?? 0) >= at;
        if (now === seen) return;
        seen = now;
        if (isCalm()) return;
        if (seen && (!played || el.dataset.scene === "rest")) play();
        else wait();
        if (played && !again) watch.disconnect();
      },
      { threshold: [0, at] },
    );
    watch.observe(el);
    const stop = onCalm(() => {
      window.clearTimeout(timer);
      played = true;
      if (isCalm()) delete el.dataset.scene;
      else wait();
    });
    return () => {
      window.clearTimeout(timer);
      watch.disconnect();
      stop();
      delete el.dataset.scene;
    };
  }, [at, again]);
  return (
    <div ref={box} className={className}>
      {children}
    </div>
  );
}
