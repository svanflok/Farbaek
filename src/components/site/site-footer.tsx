import Link from "next/link";
import type { CSSProperties } from "react";
import { CookieChoicesButton } from "@/components/analytics/analytics-consent";
import { Kitten } from "@/components/brand/kitten/kitten";
import { ThemeChoice } from "@/components/theme/theme-choice";
import { Scene } from "@/components/ui/scene";
import { CONTACT } from "@/config/contact";
import { LEGAL_DOCS } from "@/config/legal";
import { DEFAULT_THEME } from "@/core/theme/theme";
import { SHELL } from "./shell";
import { MORE_LINKS, SPACES } from "./spaces";
import "./site-shell.css";

const COLUMNS = [
  { title: "Product", links: SPACES.map((s) => ({ href: s.page, label: s.name })) },
  { title: "More", links: [...MORE_LINKS, { href: "/proofpack/v1", label: "ProofPack format" }, { href: "/sign-in", label: "Sign in" }] },
];

const LINK = "inline-flex min-h-11 min-w-11 items-center text-base text-ink-2 underline-offset-4 transition-colors duration-150 hover:text-ink hover:underline";

/** The name's letters, each able to rise on its own. */
const letters = (part: string, from: number) =>
  [...part].map((letter, i) => (
    <span key={i} className="wordmark-letter" style={{ "--turn": from + i } as CSSProperties}>
      {letter}
    </span>
  ));

/**
 * The public site's footer (ADR 0382): the links, how to reach Farbaek, the look and the legal pages, then the name across the
 * page with the cat sitting between the b and the k. The letters rise into place the first time they are reached, then he lands.
 */
export function SiteFooter() {
  return (
    <footer className="overflow-hidden border-t border-line bg-page">
      <div className={`${SHELL} pt-14 md:pt-20`}>
        <div className="grid grid-cols-2 gap-x-8 gap-y-12 md:grid-cols-3 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <p data-proportion-exempt className="max-w-[17ch] text-2xl font-semibold leading-[1.15] tracking-[-0.03em] text-ink">From idea to verified software, with control at every step.</p>
            <Link
              href="/sign-in?next=/app/chat"
              className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 text-base font-semibold text-on-primary transition-[transform,background-color] duration-150 hover:bg-primary-hover active:scale-[0.97]"
            >
              Try Farbaek AI
            </Link>
            <p className="mt-3 text-sm text-ink-3">Start free, no card.</p>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="text-base font-semibold text-ink">{col.title}</p>
              <ul className="mt-2">
                {col.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={LINK}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <address className="col-span-2 not-italic md:col-span-1">
            <p className="text-base font-semibold text-ink">Contact</p>
            <p className="mt-2">
              <a href={`mailto:${CONTACT.hello}`} className={LINK}>
                {CONTACT.hello}
              </a>
              <span className="block text-sm text-ink-3">For questions and teams</span>
            </p>
            <p className="mt-3">
              <a href={`mailto:${CONTACT.support}`} className={LINK}>
                {CONTACT.support}
              </a>
              <span className="block text-sm text-ink-3">For help with your account</span>
            </p>
          </address>
        </div>

        <div className="mt-14 flex flex-col gap-x-8 gap-y-3 border-t border-line pt-4 md:mt-20 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Legal">
            <ul className="flex flex-wrap gap-x-6 text-sm">
              {LEGAL_DOCS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="inline-flex min-h-11 min-w-11 items-center text-ink-3 underline-offset-4 transition-colors duration-150 hover:text-ink hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
              <CookieChoicesButton />
            </ul>
          </nav>
          {/* Light, Dark or Auto, for the whole of Farbaek (ADR 0232). The page is built ahead of time, so it starts from Light and the control reads the page's mark. */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p id="site-look" className="text-sm text-ink-3">
              Appearance
            </p>
            <ThemeChoice saved={DEFAULT_THEME} labelledBy="site-look" />
          </div>
        </div>
      </div>

      {/* The name, as large as the page is wide. It is said in words in the header, so this one is only seen. */}
      <div aria-hidden className={`${SHELL} pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8 md:pb-10 md:pt-10`}>
        <Scene className="wordmark" at={0.35}>
          <p className="wordmark-letters relative whitespace-nowrap font-semibold text-ink">
            {letters("Farb", 0)}
            <span className="relative">
              {letters("ae", 4)}
              <Kitten className="wordmark-cat" />
            </span>
            {letters("k", 6)}
          </p>
        </Scene>
      </div>
    </footer>
  );
}
