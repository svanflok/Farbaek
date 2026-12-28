import Link from "next/link";
import { BrandLogo } from "@/components/brand/brand-logo";
import { HeaderLine } from "./header-line";
import { MobileMenu } from "./mobile-menu";
import { ProductMenu } from "./product-menu";
import { ProductPanel } from "./product-panel";
import { SHELL } from "./shell";
import { SiteNav } from "./site-nav";
import { SPACES } from "./spaces";
import "./site-shell.css";

const PRODUCT_PAGES = SPACES.map((s) => s.page);

/**
 * The public site's header (ADR 0382): white, 60px on a phone and 72px from 768px, with a hairline only once the page has
 * moved under it. The cat and the name on the left; Product, Pricing and Security in the middle; Sign in and one dark pill
 * on the right. Below 768px the links move into a full-screen menu.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 bg-page">
      <div className={`${SHELL} grid h-[3.75rem] grid-cols-[1fr_auto] items-center gap-4 md:h-[4.5rem] md:grid-cols-[1fr_auto_1fr]`}>
        {/* The name wraps onto a hidden second line when the row runs out of room (narrow phones, larger system text). */}
        <Link href="/" className="site-brand -ml-1 flex h-11 min-w-0 flex-wrap content-start gap-x-2.5 justify-self-start overflow-hidden rounded-full pl-1 pr-2" aria-label="Farbaek home">
          <span className="flex h-11 shrink-0 items-center">
            <BrandLogo height={34} alt="" preload />
          </span>
          <span className="flex h-11 items-center whitespace-nowrap text-xl font-semibold tracking-[-0.03em]">Farbaek</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center md:flex">
          <ProductMenu pages={PRODUCT_PAGES}>
            <ProductPanel />
          </ProductMenu>
          <SiteNav />
        </nav>

        <div className="flex shrink-0 items-center gap-1 justify-self-end">
          {/* Wrapper controls visibility: the link's own display class would override "hidden". */}
          <span className="hidden md:inline-flex">
            <Link href="/sign-in" className="inline-flex h-11 items-center whitespace-nowrap rounded-full px-4 text-base font-medium text-ink-2 transition-colors duration-150 hover:bg-surface-raised hover:text-ink">
              Sign in
            </Link>
          </span>
          {/* With Android's largest text there's room for the logo and the menu, which has this too. */}
          <span className="contents max-[21em]:hidden">
            <Link
              href="/sign-in?next=/app/chat"
              className="tap inline-flex h-10 items-center whitespace-nowrap rounded-full bg-primary px-4 text-body font-medium text-on-primary transition-[transform,background-color] duration-150 hover:bg-primary-hover active:scale-[0.97] md:h-11 md:px-5 md:text-base"
            >
              Try Farbaek AI
            </Link>
          </span>
          <MobileMenu />
        </div>
      </div>
      <HeaderLine />
    </header>
  );
}
