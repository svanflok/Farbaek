import Image from "next/image";
import { Kitten } from "@/components/brand/kitten/kitten";
import { SHELL } from "@/components/site/shell";
import { HERO_TITLE, HOME_LEAD } from "@/components/ui/titles";
import { ArtStage } from "./art-stage";
import { FilmLoop } from "./film-loop";
import { FILM, PHOTO } from "./credits";
import answer from "./pictures/answer.webp";
import strip from "./pictures/film-strip.webp";
import film from "./pictures/film.webp";
import macarons from "./pictures/macarons.webp";
import site from "./pictures/site-tablet.webp";
import { PromptBox } from "./prompt-box";

const SOURCE = "underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-ink";
const ART_SIZES = "(min-width: 1024px) 28rem, 70vw";

/**
 * The homepage's first screen (ADR 0382). The words and a box that works on the left; on the right, four pieces of finished
 * work that fly in and stand on the same floor in real perspective, with the cat among them. Choosing a space under the box brings its
 * piece to the front (home.css reads the radio buttons, so no script is needed). On a phone the pictures come after the box.
 */
export function HomeHero() {
  return (
    <section aria-labelledby="hero-title" className="home-hero overflow-x-clip">
      <div className={`${SHELL} grid items-center gap-x-8 gap-y-8 pt-6 max-[22em]:pt-4 md:pt-12 lg:grid-cols-2 lg:pt-8 xl:grid-cols-[minmax(0,35.5rem)_minmax(0,1fr)]`}>
        <div className="relative z-10">
          <h1 id="hero-title" className={HERO_TITLE}>
            Ask, create and build with Farbaek AI.
          </h1>
          <p className={`home-beside mt-4 max-w-[34rem] max-[22em]:mt-3 md:mt-6 ${HOME_LEAD}`}>One assistant for questions, writing and code, pictures and video, and the sites and apps it builds and checks for you.</p>
          <div className="home-beside mt-5 max-w-[35.5rem] max-[22em]:mt-4 md:mt-8 short:mt-5">
            <PromptBox name="hero" />
          </div>
        </div>
        <figure className="home-art">
          <ArtStage
            note={
              <>
                Samples. The{" "}
                <a href={PHOTO.page} rel="noopener" className={SOURCE}>
                  photo
                </a>{" "}
                and the{" "}
                <a href={FILM.page} rel="noopener" className={SOURCE}>
                  film
                </a>{" "}
                are stock, not made with Farbaek.
              </>
            }
          >
            {/* The largest picture on the first screen is asked for first; the rest wait for the page's own styles and font. */}
            <div data-shown-by="hero-build" className="home-piece home-piece-site">
              <span className="home-shade" />
              <Image src={site} alt="A sample website for a cat café: Coffee is better with cats." sizes={ART_SIZES} className="home-face" loading="eager" fetchPriority="high" />
            </div>
            <div data-shown-by="hero-images" className="home-piece home-piece-images">
              <span className="home-shade" />
              <Image src={macarons} alt="Two heart-shaped macarons and a pink flower on a white plate." sizes="(min-width: 1024px) 18rem, 45vw" className="home-face" />
            </div>
            <div data-shown-by="hero-video" className="home-piece home-piece-video">
              <span className="home-shade" />
              <span className="home-face home-film">
                <span>
                  <FilmLoop bare src="/media/home/lighthouse-small.mp4" still={<Image src={film} alt="A red and white lighthouse above a dark blue sea." sizes={ART_SIZES} />} />
                </span>
                <Image src={strip} alt="" sizes={ART_SIZES} />
              </span>
            </div>
            <div data-shown-by="hero-chat" className="home-piece home-piece-chat">
              <span className="home-shade" />
              <span className="home-face home-answer">
                <Image src={answer} alt="A sample answer from Chat that plans a bakery's launch week, day by day." sizes={ART_SIZES} />
              </span>
            </div>
            <div className="home-piece home-cat">
              <span className="home-shade" />
              <Kitten className="home-face" eager />
            </div>
          </ArtStage>
        </figure>
      </div>
      <p className={`${SHELL} mt-12 md:mt-16 lg:mt-10`}>
        <span className="block border-t border-line pt-6 text-[clamp(1.0625rem,1.6vw,1.375rem)] font-medium leading-snug tracking-[-0.015em] text-ink">
          Claude Sonnet writes, plans and codes. <span className="text-ink-2">Models from OpenAI and Google make the pictures and video.</span>
        </span>
      </p>
    </section>
  );
}
