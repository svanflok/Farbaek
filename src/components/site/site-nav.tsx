"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS } from "./nav-links";

/** The header's links beside Product, with the page you're on marked (ADR 0214, ADR 0382). */
export function SiteNav() {
  const pathname = usePathname();
  return (
    <ul className="flex items-center">
      {NAV_LINKS.map((link) => {
        const here = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <li key={link.href}>
            <Link
              href={link.href}
              aria-current={here ? "page" : undefined}
              className={`inline-flex h-11 items-center rounded-full px-4 text-base font-medium transition-colors duration-150 hover:bg-surface-raised ${here ? "text-ink" : "text-ink-2 hover:text-ink"}`}
            >
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
