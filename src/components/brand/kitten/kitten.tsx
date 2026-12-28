"use client";

import { useEffect, useRef } from "react";
import { isCalm } from "@/components/ui/calm";
import { LOGO } from "../brand-logo";
import type { Figure } from "./figure";
import "./kitten.css";

const IDLE = 2500;
/** How often he turns round by himself. */
const TURN = 9_000;

/**
 * The logo, sitting on the page as a solid figure (ADR 0383). The flat drawing is in the page from the start and stays if
 * anything is missing: scripts, WebGL, or the person's wish to save data. Once the page is quiet and he is near the screen,
 * the figure takes the drawing's place in the same spot. A form control can name a piece of the page with
 * `data-shown-by="<its id>"`: when that control is chosen, he looks at the piece.
 *
 * When his own way in ends (a CSS animation called "kitten-lands"), he hops, as soon as he is there to do it.
 *
 * He turns round by himself every nine seconds he is on screen, though not while someone is writing.
 *
 * He is decoration, so he is hidden from a screen reader and is not in the Tab order. Pressing him makes him hop.
 */
export function Kitten({ className = "", eager = false }: { className?: string; eager?: boolean }) {
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saving || !("ResizeObserver" in window)) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let figure: Figure | null = null;
    let gone = false;
    let started = false;
    let near = false;
    let quiet = false;
    /** He has landed before the figure was ready: the hop is still to come. */
    let owed = false;
    const canvas = document.createElement("canvas");
    canvas.className = "kitten-figure";

    const start = async () => {
      if (started || !near || !quiet || gone) return;
      started = true;
      try {
        const { bring } = await import("./figure");
        if (gone) return;
        el.append(canvas);
        figure = await bring(canvas, {
          still,
          night: () => getComputedStyle(el).colorScheme.includes("dark"),
          ready: () => {
            el.setAttribute("data-solid", "");
          },
          lost: () => el.removeAttribute("data-solid"),
        });
        if (!figure || gone) {
          figure?.destroy();
          canvas.remove();
        } else if (owed) {
          figure.play();
        }
      } catch {
        // The drawing is already there; nothing is missing.
        canvas.remove();
      }
    };

    const watch = new IntersectionObserver(([e]) => {
      near = Boolean(e?.isIntersecting);
      if (near) void start();
      figure?.show(near);
    }, { rootMargin: "120px" });
    watch.observe(el);

    const settle = () => {
      const later = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 300));
      later(() => {
        quiet = true;
        void start();
      }, { timeout: IDLE });
    };
    if (document.readyState === "complete") settle();
    else window.addEventListener("load", settle, { once: true });

    const middle = (t: Element) => {
      const r = t.getBoundingClientRect();
      figure?.look(r.left + r.width / 2, r.top + r.height / 2);
    };
    const pointer = (e: PointerEvent) => figure?.look(e.clientX, e.clientY);
    const press = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) figure?.play();
    };
    const change = (e: Event) => {
      const t = e.target as HTMLElement;
      const shown = t.id ? document.querySelector(`[data-shown-by="${CSS.escape(t.id)}"]`) : null;
      if (shown) middle(shown);
    };
    const write = (e: Event) => {
      if ((e.target as Element).matches("textarea, input:not([type=radio])")) middle(e.target as Element);
    };
    const landed = (e: AnimationEvent) => {
      if (e.animationName !== "kitten-lands") return;
      if (figure) figure.play();
      else owed = true;
    };
    const wake = () => figure?.wake();
    const turning = window.setInterval(() => {
      if (near && !document.hidden && !isCalm() && !document.activeElement?.matches("textarea, input:not([type=radio])")) figure?.play();
    }, TURN);
    el.addEventListener("animationend", landed);
    window.addEventListener("pointermove", pointer, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    window.addEventListener("scroll", wake, { passive: true });
    document.addEventListener("change", change);
    document.addEventListener("focusin", write);
    document.addEventListener("input", write);
    return () => {
      gone = true;
      window.clearInterval(turning);
      watch.disconnect();
      el.removeEventListener("animationend", landed);
      window.removeEventListener("load", settle);
      window.removeEventListener("pointermove", pointer);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("scroll", wake);
      document.removeEventListener("change", change);
      document.removeEventListener("focusin", write);
      document.removeEventListener("input", write);
      figure?.destroy();
      canvas.remove();
    };
  }, []);

  return (
    <span ref={box} aria-hidden className={`kitten ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- a small vector file: there is nothing for the image service to resize */}
      <img src={LOGO.src} alt="" width={LOGO.width} height={LOGO.height} loading={eager ? "eager" : "lazy"} decoding="async" />
    </span>
  );
}
