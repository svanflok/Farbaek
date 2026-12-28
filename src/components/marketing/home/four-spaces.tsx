import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { SHELL } from "@/components/site/shell";
import { space, type Space } from "@/components/site/spaces";
import { HOME_PART, HOME_TITLE } from "@/components/ui/titles";
import { FILM, PHOTO } from "./credits";
import { FilmLoop } from "./film-loop";
import { QUIET_ARROW, SECTION } from "./kit";
import answerWide from "./pictures/answer-wide.webp";
import answer from "./pictures/answer.webp";
import macarons from "./pictures/macarons-wide.webp";
import filmPoster from "./pictures/film-poster.webp";
import sitePhone from "./pictures/site-phone.webp";
import site from "./pictures/site.webp";
import { Shot } from "./shot";
import { SpaceStage, type SpaceCard } from "./space-stage";

/** A card's words: one line, whose picture it is when it is stock, and one way in, on the space's own colour. */
function Words({ id, line, stock }: { id: Space["id"]; line: string; stock?: { what: string; by: string; page: string } }) {
  const it = space(id);
  return (
    <div className="home-space-words flex flex-col items-start justify-end gap-5 p-6 text-media-on md:p-10">
      <div>
        <h3 className={`max-w-[15ch] ${HOME_PART}`}>{line}</h3>
        {stock ? (
          <p className="mt-2 text-sm leading-snug">
            {stock.what} by{" "}
            <a href={stock.page} rel="noopener" className="underline underline-offset-4 focus-visible:outline-white">
              {stock.by}
            </a>{" "}
            on Pixabay, not made with Farbaek.
          </p>
        ) : null}
      </div>
      <Link href={it.page} className="group/quiet inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-base font-semibold text-media transition-transform duration-150 active:scale-[0.97] focus-visible:outline-white">
        Explore {it.name}
        <ArrowRightIcon size={16} weight="bold" aria-hidden className={QUIET_ARROW} />
      </Link>
    </div>
  );
}

function Card({ tone, words, children, layout }: { tone: string; words: ReactNode; children: ReactNode; layout: "side" | "under" }) {
  return (
    <article className={`home-space-card ${layout === "under" ? "home-space-under" : ""} ${tone}`}>
      <div className="relative overflow-hidden">{children}</div>
      {words}
    </article>
  );
}

const CARDS: readonly SpaceCard[] = [
  {
    id: "chat",
    name: "Chat",
    tone: "bg-media-chat",
    card: (
      <Card layout="side" tone="bg-media-chat" words={<Words id="chat" line="Ask anything, and add your PDFs and pictures." />}>
        <div className="home-panel absolute inset-x-5 top-5 overflow-hidden rounded-[1rem] bg-white p-3 md:inset-x-10 md:top-10 md:rounded-md md:p-8">
          <Shot wide={answerWide} small={answer} className="mx-auto max-md:w-full" alt="A sample answer: a bakery's launch week, day by day, with a budget table that adds up to $95." />
        </div>
      </Card>
    ),
  },
  {
    id: "images",
    name: "Images",
    tone: "bg-media-images",
    card: (
      <Card layout="under" tone="bg-media-images" words={<Words id="images" line="Describe a picture and pick a style." stock={{ what: "Stock photo", ...PHOTO }} />}>
        <Image src={macarons} alt="A stock photo: two heart-shaped macarons and a pink flower on a white plate, beside a cup of coffee." fill sizes="(min-width: 1024px) 70vw, 90vw" className="object-cover object-[20%_60%]" />
      </Card>
    ),
  },
  {
    id: "video",
    name: "Video",
    tone: "bg-media-video",
    card: (
      <Card layout="side" tone="bg-media-video" words={<Words id="video" line="Short films with sound, up to ten seconds." stock={{ what: "Stock film", ...FILM }} />}>
        <FilmLoop
          src="/media/home/lighthouse.mp4"
          still={<Image src={filmPoster} alt="A stock film: a slow approach to a red and white lighthouse above a dark blue sea." fill sizes="(min-width: 1024px) 45vw, 90vw" className="object-cover" />}
        />
      </Card>
    ),
  },
  {
    id: "build",
    name: "Build",
    tone: "bg-media-build",
    card: (
      <Card layout="side" tone="bg-media-build" words={<Words id="build" line="Websites and apps, checked before they go live." />}>
        <div className="home-panel absolute left-5 top-5 overflow-hidden rounded-[1rem] bg-white md:left-10 md:top-10 md:rounded-md">
          <Shot wide={site} small={sitePhone} alt="A sample site for a cat café called Tumblepaw: a tabby cat on a pink wall." />
        </div>
      </Card>
    ),
  },
];

export function FourSpaces() {
  return (
    <section id="spaces" aria-labelledby="spaces-title" className={`scroll-mt-16 overflow-x-clip ${SECTION}`}>
      <div className={SHELL}>
        <h2 id="spaces-title" className={`mx-auto mb-8 max-w-[13ch] text-center md:mb-10 ${HOME_TITLE}`}>
          Four spaces, one assistant.
        </h2>
      </div>
      <SpaceStage cards={CARDS} labelledBy="spaces-title" />
      <p className={`${SHELL} mt-6 text-balance text-center text-sm leading-relaxed text-ink-3`}>
        The answer and the site are samples, for businesses that don&apos;t exist. The cat on the site is a stock photo too.
      </p>
    </section>
  );
}
