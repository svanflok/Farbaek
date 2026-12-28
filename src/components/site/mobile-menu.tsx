"use client";

/**
 * The public site's menu below 768px (ADR 0382): a full-screen white sheet
 * under the header, one row for each place and both buttons fixed at the
 * bottom. It's a modal: focus moves in and stays in, Escape closes it and
 * focus returns to the button, and the page behind doesn't scroll. Still
 * under reduced motion.
 *
 * The motion is CSS (sheet-in, sheet-out, menu-rise in globals.css), so
 * every public page doesn't download an animation library for a menu
 * (ADR 0052).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { NAV_LINKS } from "./nav-links";
import { SPACES } from "./spaces";

/** The spaces, then the other pages the header names. */
const GROUPS = [SPACES.map((s) => ({ href: s.page, label: s.name })), NAV_LINKS];

/** How long the sheet takes to fade out; it stays mounted that long. */
const CLOSE_MS = 160;
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

export function MobileMenu() {
  const [phase, setPhase] = useState<"closed" | "open" | "closing">("closed");
  const open = phase === "open";
  const panelId = useId();
  const pathname = usePathname();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // The sheet renders into the body, so nothing round the header can clip or size it.
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);

  const close = (refocus = true) => {
    // Under reduced motion it goes at once; otherwise it fades out first.
    setPhase(window.matchMedia(REDUCE_QUERY).matches ? "closed" : "closing");
    if (refocus) buttonRef.current?.focus();
  };

  useEffect(() => {
    if (phase !== "closing") return;
    const t = window.setTimeout(() => setPhase("closed"), CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setPhase("closed");
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    // Focus the first link once the sheet is there.
    const t = window.setTimeout(() => panelRef.current?.querySelector<HTMLElement>("a")?.focus(), 30);
    // The sheet is for narrow screens: close it if the window grows past the breakpoint.
    const wide = window.matchMedia("(min-width: 768px)");
    const onWide = () => wide.matches && setPhase("closed");
    wide.addEventListener("change", onWide);
    return () => {
      root.style.overflow = before;
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  // Tab stays inside the sheet and the menu button. The sheet sits at the end of the page, apart from the button, so every
  // step is moved by hand: letting the browser take one would land in the page behind.
  const trap = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab") return;
    const items = [...(panelRef.current?.querySelectorAll<HTMLElement>("a, button") ?? [])];
    if (buttonRef.current) items.unshift(buttonRef.current);
    if (items.length === 0) return;
    e.preventDefault();
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = at < 0 ? 0 : (at + (e.shiftKey ? -1 : 1) + items.length) % items.length;
    items[next]?.focus();
  };

  const rise = (i: number): CSSProperties => ({ animationDelay: `${i * 25}ms` });

  return (
    <div className="md:hidden" onKeyDown={open ? trap : undefined}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? close() : setPhase("open"))}
        className="relative -mr-2 inline-flex tap size-11 items-center justify-center rounded-full text-ink transition-colors duration-200 hover:bg-surface-raised"
      >
        <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
        <span aria-hidden className="relative block h-3 w-5">
          <span
            className={`absolute left-0 h-0.5 w-5 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${open ? "top-[5px] rotate-45" : "top-0"}`}
          />
          <span
            className={`absolute left-0 h-0.5 w-5 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${open ? "top-[5px] -rotate-45" : "top-[10px]"}`}
          />
        </span>
      </button>

      {mounted && phase !== "closed"
        ? createPortal(
            <div
              id={panelId}
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              inert={phase === "closing"}
              className={`fixed inset-0 z-30 flex flex-col bg-page pt-[3.75rem] ${
                phase === "closing" ? "motion-safe:animate-[sheet-out_160ms_ease_both]" : "motion-safe:animate-[sheet-in_200ms_ease_both]"
              }`}
            >
              <nav aria-label="Mobile" className="flex-1 overflow-y-auto overscroll-contain px-[max(1.25rem,env(safe-area-inset-left),env(safe-area-inset-right))] pb-6 pt-3">
                {GROUPS.map((links, g) => (
                  <ul key={links[0]!.href} className={g > 0 ? "mt-3 border-t border-line pt-3" : undefined}>
                    {links.map((link, i) => (
                      <li key={link.href} className="motion-safe:animate-[menu-rise_240ms_cubic-bezier(0.23,1,0.32,1)_both]" style={rise(i + g * SPACES.length)}>
                        <Link
                          href={link.href}
                          onClick={() => close(false)}
                          aria-current={pathname === link.href ? "page" : undefined}
                          className="flex min-h-12 items-center rounded-[1rem] py-1 text-2xl font-semibold leading-tight tracking-[-0.03em] text-ink active:text-ink-2"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ))}
              </nav>
              <div className="grid grid-cols-2 gap-3 border-t border-line px-[max(1.25rem,env(safe-area-inset-left),env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 max-[21em]:grid-cols-1">
                <Link href="/sign-in" onClick={() => close(false)} className="flex min-h-12 items-center justify-center rounded-full border border-ink bg-page px-4 text-base font-semibold text-ink active:scale-[0.97]">
                  Sign in
                </Link>
                <Link href="/sign-in?next=/app/chat" onClick={() => close(false)} className="flex min-h-12 items-center justify-center rounded-full bg-primary px-4 text-center text-base font-semibold text-on-primary active:scale-[0.97]">
                  Try Farbaek AI
                </Link>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

const noSubscribe = () => () => {};
