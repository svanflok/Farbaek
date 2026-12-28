/** What every home page section shares (ADR 0382): the room above it, and the three buttons. */

/** 72px on a phone, 112px on a tablet, 144px on a desktop, above each section. */
export const SECTION = "pt-[4.5rem] md:pt-28 lg:pt-36";

const BUTTON = "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold transition-[transform,background-color,border-color] duration-150 active:scale-[0.97]";

/** The one that matters: ink with white words. */
export const PRIMARY = `${BUTTON} bg-primary text-on-primary hover:bg-primary-hover`;
/** The other one: white with an ink edge. */
export const SECONDARY = `${BUTTON} border border-ink bg-page text-ink hover:bg-surface-raised`;
/** Words that lead somewhere: an underline when a mouse is over them. */
export const QUIET = "group/quiet inline-flex min-h-11 items-center gap-2 text-base font-semibold text-ink underline decoration-transparent decoration-2 underline-offset-[6px] transition-[text-decoration-color] duration-150 hover:decoration-ink";
/** The arrow beside them, which moves a little with the mouse. */
export const QUIET_ARROW = "transition-transform duration-150 group-hover/quiet:translate-x-1 motion-reduce:transition-none";
