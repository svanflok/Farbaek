import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AnchorLayout } from "@/components/marketing/anchor-layout";
import { BuildStory } from "@/components/marketing/home/build-story";
import { FourSpaces } from "@/components/marketing/home/four-spaces";
import { HomeHero } from "@/components/marketing/home/home-hero";
import { LastBox } from "@/components/marketing/home/last-box";
import { Numbers } from "@/components/marketing/home/numbers";
import { Questions } from "@/components/marketing/home/questions";
import { Statement } from "@/components/marketing/home/statement";
import { WaysToStart } from "@/components/marketing/home/ways-to-start";
import { HOME_DESCRIPTION, HOME_TITLE, homeStructuredData, jsonLdText } from "@/core/seo/structured-data";
import { siteUrl } from "@/server/supabase/config";
import "@/components/marketing/home/home.css";

const SOCIAL = { url: "/media/home/social.jpg", width: 1200, height: 630, alt: "Ask, create and build with Farbaek AI. The Farbaek cat among a sample answer, picture, film and website." };

export const metadata: Metadata = {
  title: { absolute: HOME_TITLE },
  description: HOME_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "Farbaek", title: HOME_TITLE, description: HOME_DESCRIPTION, images: [SOCIAL] },
  twitter: { card: "summary_large_image", title: HOME_TITLE, description: HOME_DESCRIPTION, images: [SOCIAL] },
};

/** The browser's own bar is the page's white too. */
export const viewport: Viewport = { themeColor: "#ffffff" };

/**
 * Below the first screen, each section is laid out only as it nears the
 * screen (content-visibility), so a phone paints the hero sooner (ADR 0052).
 * AnchorLayout lays them all out before an in-page jump, so anchors land
 * exactly; find-in-page and the film's visibility checks work as before.
 */
function Later({ children }: { children: ReactNode }) {
  return <div className="home-later">{children}</div>;
}

/**
 * The homepage (ADR 0382, DESIGN.md): pure white, with finished work as its only colour. A box that works beside four pieces
 * of that work; how a sentence becomes a live site; one promise; the four spaces; what is tested; two ways to start; the
 * questions people ask; and the box again.
 */
export default function HomePage() {
  return (
    <div data-home>
      {/* Facts for search engines, from a fixed object; jsonLdText escapes "<" so it can't close the tag. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(homeStructuredData(siteUrl())) }} />
      <AnchorLayout />
      <HomeHero />
      <BuildStory />
      <Later>
        <Statement />
      </Later>
      <Later>
        <FourSpaces />
      </Later>
      <Later>
        <Numbers />
      </Later>
      <Later>
        <WaysToStart />
      </Later>
      <Later>
        <Questions />
      </Later>
      <Later>
        <LastBox />
      </Later>
    </div>
  );
}
