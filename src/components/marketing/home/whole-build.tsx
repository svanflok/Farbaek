"use client";

import { PlayIcon } from "@phosphor-icons/react";
import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import { QUIET } from "./kit";

const FilmTheater = dynamic(() => import("@/components/films/film-theater").then((m) => m.FilmTheater));

/**
 * The recorded build, asked for rather than playing by itself: its player and its film are downloaded when someone presses
 * the button, or follows a link to it from another page (/#film).
 */
export function WholeBuild({ poster }: { poster: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const asked = () => {
      if (window.location.hash === "#film") setOpen(true);
    };
    // After the first paint, so arriving with the link draws the page before the player.
    const t = window.setTimeout(asked, 0);
    window.addEventListener("hashchange", asked);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("hashchange", asked);
    };
  }, []);
  return (
    <div id="film" className="mt-16 scroll-mt-24 border-t border-line pt-6 md:mt-24">
      <div className="flex flex-col gap-x-8 gap-y-2 md:flex-row md:items-center md:justify-between">
        <p className="max-w-[44rem] text-base text-ink-2">Watch the whole build of this sample site, from the first sentence to its live address. Silent, with captions.</p>
        {open ? null : (
          <button type="button" onClick={() => setOpen(true)} className={`${QUIET} shrink-0 self-start`}>
            <PlayIcon size={16} weight="fill" aria-hidden />
            Watch the whole build
          </button>
        )}
      </div>
      {open ? (
        <div className="mt-8">
          <FilmTheater id="build" poster={poster} />
        </div>
      ) : null}
    </div>
  );
}
