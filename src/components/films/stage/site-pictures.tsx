"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { SITE_PICTURES } from "./sample-site";

const Pictures = createContext<Record<string, string>>({});

/** The sample site's photographs as data addresses: a preview's frame has no network to fetch them with (ADR 0108). */
export const useSitePictures = () => useContext(Pictures);

const read = async (src: string) => {
  const blob = await (await fetch(src)).blob();
  return new Promise<string>((done, failed) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result));
    reader.onerror = () => failed(reader.error ?? new Error("The picture could not be read."));
    reader.readAsDataURL(blob);
  });
};

/** Draws the stage once every photograph is here, so no frame is ever shot without one. */
export function SitePictures({ children }: { children: ReactNode }) {
  const [pictures, setPictures] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    let gone = false;
    void Promise.all(Object.entries(SITE_PICTURES).map(async ([path, file]) => [path, await read(file.src)] as const)).then((all) => {
      if (!gone) setPictures(Object.fromEntries(all));
    });
    return () => {
      gone = true;
    };
  }, []);
  return pictures ? <Pictures value={pictures}>{children}</Pictures> : null;
}
