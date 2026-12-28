import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import type { CSSProperties } from "react";
import { SHELL } from "@/components/site/shell";
import { Scene } from "@/components/ui/scene";
import { HOME_TITLE } from "@/components/ui/titles";
import { QUIET, QUIET_ARROW, SECTION } from "./kit";

const WORDS = "Your yes covers exactly what you saw. Change one character and it no longer matches.".split(" ");

/**
 * One promise, set large. Its words light up one by one as they are scrolled past (home.css). A browser that can't tie motion
 * to scrolling lights them in turn when they arrive instead, and with reduced motion they are simply there.
 */
export function Statement() {
  return (
    <section aria-labelledby="statement-title" className={SECTION}>
      <div className={`${SHELL} text-center`}>
        <Scene>
          <h2 id="statement-title" className={`home-statement mx-auto max-w-[19ch] ${HOME_TITLE}`}>
            {WORDS.map((word, i) => (
              <span key={i}>
                <span className="home-word" style={{ "--turn": i, "--from": `${Math.round((i / WORDS.length) * 100)}%`, "--to": `${Math.round(((i + 2) / WORDS.length) * 100)}%` } as CSSProperties}>
                  {word}
                </span>{" "}
              </span>
            ))}
          </h2>
        </Scene>
        <p className="mt-6">
          <Link href="/proof#demo" className={QUIET}>
            Try it yourself
            <ArrowRightIcon size={16} weight="bold" aria-hidden className={QUIET_ARROW} />
          </Link>
        </p>
      </div>
    </section>
  );
}
