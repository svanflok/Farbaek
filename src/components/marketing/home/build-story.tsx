import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { FilmPoster } from "@/components/films/film-poster";
import { SHELL } from "@/components/site/shell";
import { Scene } from "@/components/ui/scene";
import { HOME_LEAD, HOME_PART, HOME_TITLE } from "@/components/ui/titles";
import { QUIET_ARROW, SECONDARY, SECTION } from "./kit";
import planActions from "./pictures/plan-actions.webp";
import planSmall from "./pictures/plan-small.webp";
import plan from "./pictures/plan.webp";
import publishBefore from "./pictures/publish-before.webp";
import publishButton from "./pictures/publish-button.webp";
import publish from "./pictures/publish-small.webp";
import score from "./pictures/score-card.webp";
import sitePhone from "./pictures/site-phone.webp";
import site from "./pictures/site.webp";
import steps from "./pictures/steps.webp";
import { Shot } from "./shot";
import { Covers, TypedBox, type Band } from "./story";
import { WholeBuild } from "./whole-build";

const PANEL = "home-panel absolute overflow-hidden bg-white";

/** Where each part of a photograph is, in percent of it, in the order it is written. */
const PLAN: readonly Band[] = [[11, 20.7], [31.7, 14], [46.5, 53.5, 0, 50], [46.5, 53.5, 50, 50]];
const PLAN_SMALL: readonly Band[] = [[17.1, 26], [43.4, 17], [61.4, 38.6]];
const STEPS: readonly Band[] = [[46.1, 13.3], [59.4, 13.8], [73.2, 15.4], [88.6, 11.4]];
const CHECKS: readonly Band[] = [[54.5, 9.8, 4, 92], [64.8, 14.6, 4, 92], [79.6, 10, 4, 92]];

/** One step of a build: its words on one side, and Farbaek's own screens in a Build-green frame on the other. */
function Step({ title, body, facts, again, flip = false, children }: { title: string; body: string; facts: readonly string[]; /** From one showing to the next. */ again: number; flip?: boolean; children: ReactNode }) {
  return (
    <li className={`grid items-center gap-x-16 gap-y-8 ${flip ? "xl:grid-cols-[minmax(0,48rem)_minmax(0,1fr)]" : "xl:grid-cols-[minmax(0,1fr)_minmax(0,48rem)]"}`}>
      <div className={flip ? "xl:order-2" : undefined}>
        <h3 className={HOME_PART}>{title}</h3>
        <p className={`mt-3 max-w-[32rem] ${HOME_LEAD}`}>{body}</p>
        <ul className="mt-6 max-w-[32rem] border-t border-line text-base font-medium text-ink">
          {facts.map((fact) => (
            <li key={fact} className="border-b border-line py-3">
              {fact}
            </li>
          ))}
        </ul>
      </div>
      <Scene again={again} className={`story relative h-[36rem] overflow-hidden rounded-lg bg-media-build md:h-[38rem] ${flip ? "xl:order-1" : ""}`}>
        <div className="story-room">{children}</div>
      </Scene>
    </li>
  );
}

/**
 * From one sentence to a live site (ADR 0382): the three things a person sees happen, each shown with Farbaek's own screens
 * and its sample project, a cat café. Each plays while it is on screen, holds its last
 * frame, and starts again (ADR 0384): the sentence is typed and becomes a plan, the
 * steps and the checks come in one by one, and pressing Publish brings the site. The whole build, recorded, opens under them
 * (`#film`, which other pages link to).
 */
export function BuildStory() {
  return (
    <section aria-labelledby="build-title" className={SECTION}>
      <div className={SHELL}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <h2 id="build-title" className={`max-w-[12ch] ${HOME_TITLE}`}>
            From one sentence to a live site.
          </h2>
          <Link href="/build" className={`${SECONDARY} group/quiet self-start lg:self-auto`}>
            See how Build works
            <ArrowRightIcon size={16} weight="bold" aria-hidden className={QUIET_ARROW} />
          </Link>
        </div>

        <ol className="mt-12 grid gap-20 md:mt-16 md:gap-28">
          <Step
            title="Describe it"
            body="Say what you want in plain words. Farbaek drafts a plan, and you can edit it before anything is built."
            facts={["Edit the plan first.", "Message the agent while it works.", "Bring in a .zip you already have."]}
            again={10_000}
          >
            <TypedBox />
            <div className={`${PANEL} story-plan inset-x-4 top-9 rounded-[1rem] p-4 md:inset-x-0 md:top-14 md:mx-auto md:w-[min(43rem,calc(100%-5rem))] md:rounded-md md:p-6`}>
              <div className="relative">
                <Shot wide={plan} small={planSmall} alt="The plan for a cat café's site, waiting for approval: what will change and how it will be checked." className="w-full" />
                <Covers bands={PLAN} from={2550} gap={170} className="story-wide" />
                <Covers bands={PLAN_SMALL} from={2550} gap={220} className="story-small" />
              </div>
            </div>
            <div className={`${PANEL} story-approve bottom-9 right-[max(3.75rem,calc(50%-20.25rem))] hidden rounded-full p-3 md:block`}>
              <Shot wide={planActions} alt="Two buttons: Approve and build, Edit the plan." />
            </div>
          </Step>

          <Step
            flip
            title="Check it"
            body="The agent builds in the open, then runs the plan's checks with real commands and shows you what passed."
            facts={["See each result.", "Approve exactly what you saw.", "Full security checks from Plus."]}
            again={9_500}
          >
            <div className={`${PANEL} left-10 top-16 hidden rounded-md md:block md:p-7`}>
              <div className="relative w-max">
                <Shot wide={steps} alt="The agent's steps: files it edited, a message from the person, and the site reviewed." />
                <Covers bands={STEPS} from={200} gap={260} className="story-wide" />
              </div>
            </div>
            <div className={`${PANEL} story-score left-1/2 top-5 w-[min(18.9375rem,calc(100%-2rem))] -translate-x-1/2 rounded-[1.25rem] md:left-auto md:right-10 md:top-9 md:w-[18.9375rem] md:translate-x-0 md:rounded-md`}>
              <div className="relative">
                <Shot wide={score} alt="A security check with a score of 100, grade A: nothing critical, high, medium or low was found." className="w-full" />
                <Covers bands={CHECKS} from={2700} gap={320} className="story-wide" />
                <Covers bands={CHECKS} from={500} gap={450} className="story-small" />
              </div>
            </div>
          </Step>

          <Step
            title="Publish it"
            body="Say yes, and your site goes live at its own address after Farbaek's rules check."
            facts={["Its own address.", "Put an earlier version back.", "Download your code any time."]}
            again={8_500}
          >
            <div className={`${PANEL} story-site left-[calc(50%-8.75rem)] top-6 rounded-[1.25rem] md:inset-x-0 md:top-12 md:mx-auto md:w-[min(43rem,calc(100%-5rem))] md:rounded-md`}>
              <Shot wide={site} small={sitePhone} className="w-[17.5rem] md:w-full" alt="The finished site, live at its own address: a tabby cat on a pink wall beside the words Coffee is better with cats." />
            </div>
            <div className={`${PANEL} story-publish bottom-4 right-[max(1rem,calc(50%-9.5rem))] rounded-[1rem] p-4 md:bottom-9 md:right-[max(3.75rem,calc(50%-20.25rem))] md:rounded-md md:p-5`}>
              <div className="relative">
                <Shot wide={publish} alt="Publish, marked live: version 1, published after a security check that scored 100." />
                <span aria-hidden className="story-only story-before absolute inset-0">
                  <span className="absolute -right-1 -top-0.5 bg-white pl-2">
                    <Shot wide={publishBefore} alt="" />
                  </span>
                  <span className="absolute inset-x-0 bottom-0 top-[30%] flex items-end bg-white">
                    <span className="story-press -ml-1">
                      <Shot wide={publishButton} alt="" />
                    </span>
                  </span>
                </span>
              </div>
            </div>
          </Step>
        </ol>

        <WholeBuild poster={<FilmPoster id="build" sizes="calc(100vw - 2.5rem)" wideSizes="(min-width: 1280px) 960px, 72vw" />} />
      </div>
    </section>
  );
}
