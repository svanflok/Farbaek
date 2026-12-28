/**
 * The width the public shell and the homepage share (ADR 0382): 1312px of content, with 20, 32 or 48px at the sides, or
 * the phone's own safe area where that is larger. The other public pages keep `Container`.
 */
export const SHELL = "mx-auto w-full max-w-[88rem] px-[max(1.25rem,env(safe-area-inset-left),env(safe-area-inset-right))] md:px-8 lg:px-12";
