import { useSyncExternalStore } from "react";

/**
 * The page's one pause (WCAG 2.2.2): it stills everything that moves by itself, until the page is left. Its button is out of
 * sight until the keyboard reaches it (art-stage.tsx), as the owner asked; a device set to reduce motion never starts any of it.
 */
let calm = false;
const heard = new Set<() => void>();

export function onCalm(changed: () => void) {
  heard.add(changed);
  return () => {
    heard.delete(changed);
  };
}

export const isCalm = () => calm;

export function useCalm() {
  return useSyncExternalStore(onCalm, isCalm, () => false);
}

export function setCalm(next: boolean) {
  calm = next;
  for (const changed of heard) changed();
}
