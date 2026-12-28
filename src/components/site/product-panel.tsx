import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import Image from "next/image";
import Link from "next/link";
import run from "@/components/marketing/home/pictures/run.webp";
import { SPACES } from "./spaces";

/** What the Product panel holds: the six spaces, each with one plain line, and one real picture of Build at work. */
export function ProductPanel() {
  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,21rem)_minmax(0,1fr)]">
      <ul className="grid content-between">
        {SPACES.map((space) => {
          const SpaceIcon = space.icon;
          return (
            <li key={space.id}>
              <Link href={space.page} className="flex min-h-16 items-center gap-4 rounded-[1rem] px-4 py-2.5 transition-colors duration-150 hover:bg-surface-raised">
                <SpaceIcon size={24} aria-hidden className="shrink-0 text-ink" />
                <span className="grid">
                  <span className="text-base font-semibold tracking-[-0.01em] text-ink">{space.name}</span>
                  <span className="text-sm leading-snug text-ink-2">{space.line}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <Link href="/build" className="group/build relative flex min-h-[25rem] flex-col overflow-hidden rounded-[1rem] bg-media-build text-media-on">
        <span className="relative ml-6 mt-6 block flex-1 overflow-hidden rounded-tl-[1rem] bg-media-on">
          <Image
            src={run}
            alt="Build at work on a sample site for a cat café: the agent's steps beside the finished page."
            width={749}
            height={660}
            className="absolute left-5 top-5 max-w-none"
          />
        </span>
        <span className="relative flex items-center justify-between gap-4 bg-media-build px-6 py-5 text-base font-semibold">
          Watch a site get built and checked
          <ArrowRightIcon size={20} weight="bold" aria-hidden className="transition-transform duration-200 group-hover/build:translate-x-1 motion-reduce:transition-none" />
        </span>
      </Link>
    </div>
  );
}
