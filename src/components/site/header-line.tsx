"use client";

import { useEffect, useRef } from "react";

/** The header's hairline: there once the page has moved under it, not before. Without scripts there is simply no line. */
export function HeaderLine() {
  const line = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = line.current;
    if (!el) return;
    let shown: boolean | null = null;
    const update = () => {
      const next = window.scrollY > 8;
      if (next === shown) return;
      shown = next;
      el.style.opacity = next ? "1" : "0";
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return <span ref={line} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-line opacity-0 transition-opacity duration-200 motion-reduce:transition-none" />;
}
