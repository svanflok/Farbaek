"use client";

import { CaretDownIcon } from "@phosphor-icons/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";

/**
 * Product, in the header (ADR 0382): a <details>, so it opens with a click, Enter or Space even before scripts load. This
 * adds what a menu should also do: Escape closes it and gives focus back, a press outside or focus moving on closes it, and
 * following one of its links does too. The panel itself is drawn on the server.
 */
export function ProductMenu({ pages, children }: { pages: readonly string[]; children: ReactNode }) {
  const root = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();
  const here = pages.some((page) => pathname === page || pathname.startsWith(`${page}/`));

  useEffect(() => {
    const menu = root.current;
    if (!menu) return;
    const outside = (e: PointerEvent) => {
      if (menu.open && !menu.contains(e.target as Node)) menu.open = false;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !menu.open) return;
      const inside = menu.contains(document.activeElement);
      menu.open = false;
      if (inside) menu.querySelector("summary")?.focus();
    };
    const movedOn = (e: FocusEvent) => {
      if (menu.open && e.relatedTarget instanceof Node && !menu.contains(e.relatedTarget)) menu.open = false;
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", onKey);
    menu.addEventListener("focusout", movedOn);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", onKey);
      menu.removeEventListener("focusout", movedOn);
    };
  }, []);

  // The panel's picture is asked for as someone reaches for the menu, so it is there when the panel opens.
  const ready = () => {
    for (const picture of root.current?.querySelectorAll("img") ?? []) picture.loading = "eager";
  };

  const followed = (e: MouseEvent) => {
    if (root.current && (e.target as Element).closest("a")) root.current.open = false;
  };

  return (
    <details ref={root} onPointerEnter={ready} onFocus={ready} className="product-menu group/product">
      <summary
        className={`inline-flex h-11 cursor-pointer select-none items-center gap-1.5 rounded-full px-4 text-base font-medium transition-colors duration-150 hover:bg-surface-raised group-open/product:bg-surface-raised ${here ? "text-ink" : "text-ink-2 hover:text-ink group-open/product:text-ink"}`}
      >
        Product
        <CaretDownIcon size={14} weight="bold" aria-hidden className="product-caret" />
      </summary>
      {/* The links inside are what is pressed; this only closes the panel behind them. */}
      <div onClick={followed} className="product-panel absolute inset-x-8 top-[calc(100%-0.25rem)] mx-auto max-w-[60rem] rounded-lg bg-page p-3 shadow-lift ring-1 ring-line lg:inset-x-12">
        {children}
      </div>
    </details>
  );
}
