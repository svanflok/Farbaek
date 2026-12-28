import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { SHELL } from "@/components/site/shell";
import { HOME_PART } from "@/components/ui/titles";
import { CONTACT } from "@/config/contact";
import { SECTION } from "./kit";
import cafePhone from "./pictures/site-phone.webp";
import cafe from "./pictures/site-tablet.webp";
import hotel from "./pictures/template-hotel.webp";
import salon from "./pictures/template-salon.webp";
import studio from "./pictures/template-studio.webp";

const MAIN = "inline-flex min-h-12 items-center rounded-full bg-white px-6 text-base font-semibold text-media transition-transform duration-150 active:scale-[0.97] focus-visible:outline-white";
const OTHER = "inline-flex min-h-12 items-center rounded-full border border-white/70 px-6 text-base font-semibold text-media-on transition-[transform,border-color,background-color] duration-150 hover:border-white hover:bg-white/10 active:scale-[0.97] focus-visible:outline-white";

function Way({ title, body, tone, links, children }: { title: string; body: string; tone: string; links: ReactNode; children: ReactNode }) {
  return (
    <article className={`home-way flex flex-col overflow-hidden rounded-lg text-media-on lg:min-h-[42rem] ${tone}`}>
      <div className="p-6 pb-8 md:p-10 md:pb-8">
        <h3 className={HOME_PART}>{title}</h3>
        <p className="mt-3 max-w-[32rem] text-pretty text-lg leading-relaxed">{body}</p>
        <div className="mt-6 flex flex-wrap gap-3">{links}</div>
      </div>
      <div className="home-shelf">{children}</div>
    </article>
  );
}

/** Two people, two ways in: one site for someone on their own, several for a studio. The pictures are the sample café and Farbaek's own templates. */
export function WaysToStart() {
  return (
    <section aria-labelledby="start-title" className={SECTION}>
      <h2 id="start-title" className="sr-only">
        Two ways to start
      </h2>
      <div className={`${SHELL} grid gap-5 lg:grid-cols-2 lg:gap-6`}>
        <Way
          title="Building on your own?"
          body="Start free with one project. Plus adds full security checks and room for ten."
          tone="bg-media-images"
          links={
            <>
              <Link href="/sign-in" className={MAIN}>
                Start free
              </Link>
              <Link href="/pricing" className={OTHER}>
                See the plans
              </Link>
            </>
          }
        >
          <Image src={cafe} alt="A sample site for a cat café." sizes="(min-width: 1024px) 34rem, 84vw" className="home-shelf-wide" />
          <Image src={cafePhone} alt="The same site on a phone." sizes="(min-width: 1024px) 14rem, 33vw" className="home-shelf-phone" />
        </Way>
        <Way
          title="Working with clients or a team?"
          body="Studio gives you three seats and team collaboration. Max adds roles, permissions and priority support."
          tone="bg-media-video"
          links={
            <>
              <Link href="/pricing" className={MAIN}>
                Compare plans
              </Link>
              <a href={`mailto:${CONTACT.hello}`} className={OTHER}>
                Email us
              </a>
            </>
          }
        >
          <Image src={studio} alt="A sample photography studio's site." sizes="(min-width: 1024px) 22rem, 58vw" className="home-shelf-left" />
          <Image src={salon} alt="A sample hair salon's booking site." sizes="(min-width: 1024px) 22rem, 58vw" className="home-shelf-right" />
          <Image src={hotel} alt="A sample hotel's site." sizes="(min-width: 1024px) 28rem, 70vw" className="home-shelf-front" />
        </Way>
      </div>
    </section>
  );
}
