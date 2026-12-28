"use client";

import { PauseIcon, PlayIcon } from "@phosphor-icons/react";
import { useEffect, useRef, type ReactNode } from "react";
import { setCalm, useCalm } from "@/components/ui/calm";

/**
 * The hero's pieces, once they stand together: they drift a little (home.css, only while `data-drift` says so) and lean toward
 * the mouse, at most 4 degrees. A finger leaves them still, and out of sight they stop. The button that stops the whole page's
 * motion is not seen until the keyboard reaches it.
 */
export function ArtStage({ children, note }: { children: ReactNode; note: ReactNode }) {
  const view = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const calm = useCalm();

  useEffect(() => {
    const el = view.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const watch = new IntersectionObserver(([entry]) => {
      el.dataset.drift = !calm && entry?.isIntersecting ? "on" : "paused";
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [calm]);

  useEffect(() => {
    const el = scene.current;
    const area = el?.closest<HTMLElement>("section");
    if (!el || !area) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      frame = 0;
      el.style.transform = `rotateY(${x.toFixed(2)}deg) rotateX(${y.toFixed(2)}deg)`;
    };
    const move = (e: PointerEvent) => {
      const box = area.getBoundingClientRect();
      x = ((e.clientX - box.left) / box.width - 0.5) * 8;
      y = ((e.clientY - box.top) / box.height - 0.5) * -4;
      frame ||= requestAnimationFrame(paint);
    };
    const leave = () => {
      x = 0;
      y = 0;
      frame ||= requestAnimationFrame(paint);
    };
    area.addEventListener("pointermove", move, { passive: true });
    area.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <>
      <div ref={view} className="home-view">
        <div ref={scene} className="home-scene">
          {children}
        </div>
      </div>
      <figcaption className="home-art-note text-balance text-center text-sm leading-snug text-ink-3">
        {note}
        <button
          type="button"
          onClick={() => setCalm(!calm)}
          aria-label={calm ? "Play the moving pictures" : "Pause the moving pictures"}
          className="home-pause home-hidden-button absolute -top-3 right-0 inline-flex size-11 items-center justify-center rounded-full border border-line-2 bg-page text-ink transition-[transform,border-color] duration-150 hover:border-ink active:scale-[0.97]"
        >
          {calm ? <PlayIcon size={16} weight="fill" aria-hidden /> : <PauseIcon size={16} weight="fill" aria-hidden />}
        </button>
      </figcaption>
    </>
  );
}
