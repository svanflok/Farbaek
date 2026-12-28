"use client";

/**
 * The homepage's box (ADR 0382): what a visitor types is the start of their work, in the space they choose. It waits in this
 * browser while they sign in, never in an address, and is in that space's box when they arrive. The choice is a set of radio
 * buttons, so the arrow keys move it and the hero's pictures follow it with CSS alone; before scripts load, sending still
 * opens the right space, only without the words.
 */
import { ArrowUpIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type RefObject } from "react";
import { useCalm } from "@/components/ui/calm";
import { PROMPT_MAX, PROMPT_STORAGE_KEY } from "@/core/agent/prompt-start";
import { HOME_QUESTION_KEY, STUDIO_PROMPT_KEY } from "@/core/chat/protocol";

/** What each space asks of the box: where its words wait, how many it takes, examples that fit two lines on a small phone, and its colour when chosen. */
const TAKES = {
  chat: { key: HOME_QUESTION_KEY, max: 8_000, examples: ["Plan a launch week for my bakery, with a budget", "Explain this rent agreement in plain words", "Compare two job offers, side by side"], chosen: "has-checked:border-media-chat has-checked:bg-media-chat" },
  images: { key: STUDIO_PROMPT_KEY, max: 2_000, examples: ["Two heart macarons on a white plate, soft light", "A paper boat on a still lake at sunrise", "A jazz night poster in two colours"], chosen: "has-checked:border-media-images has-checked:bg-media-images" },
  video: { key: STUDIO_PROMPT_KEY, max: 2_000, examples: ["A slow push-in on a lighthouse by the sea", "Steam rising from a cup of tea by a window", "Rain on a quiet street at night"], chosen: "has-checked:border-media-video has-checked:bg-media-video" },
  build: { key: PROMPT_STORAGE_KEY, max: PROMPT_MAX, examples: ["A site for our cat café, with the menu and hours", "A booking page for a hair salon", "A simple portfolio for a photographer"], chosen: "has-checked:border-media-build has-checked:bg-media-build" },
} as const;

/** A space the box can send to: its name and where it opens in the app. */
export interface PromptPlace {
  id: keyof typeof TAKES;
  name: string;
  app: string;
}

const EXAMPLE_TIME = 4_000;

/**
 * Which example the empty box shows: the next one every four seconds. It holds still while the box is being used or has words
 * in it, while the page is hidden, after the page's pause button, and with reduced motion.
 */
function useExample(box: RefObject<HTMLTextAreaElement | null>, count: number) {
  const calm = useCalm();
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (calm || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      const el = box.current;
      if (el && !el.value && document.activeElement !== el && !document.hidden) setAt((n) => (n + 1) % count);
    }, EXAMPLE_TIME);
    return () => window.clearInterval(timer);
  }, [box, calm, count]);
  return [at, setAt] as const;
}

export function PromptForm({ places, name, center = false }: { places: readonly PromptPlace[]; /** Names this box's parts, so a page can hold two. */ name: string; center?: boolean }) {
  const router = useRouter();
  const [place, setPlace] = useState<PromptPlace["id"]>("chat");
  const [empty, setEmpty] = useState(false);
  const [going, start] = useTransition();
  const box = useRef<HTMLTextAreaElement>(null);
  const note = useId();
  const { examples } = TAKES[place];
  const [example, setExample] = useExample(box, examples.length);

  const send = (form: HTMLFormElement) => {
    const words = box.current?.value.trim() ?? "";
    if (!words) {
      setEmpty(true);
      box.current?.focus();
      return;
    }
    // Read from the form, not from state: a choice made before the page's scripts loaded counts too.
    const chosen = places.find((p) => p.app === new FormData(form).get("next")) ?? places[0]!;
    const { key, max } = TAKES[chosen.id];
    try {
      window.localStorage.setItem(key, words.slice(0, max));
    } catch {
      // Storage refused: the space opens with an empty box instead.
    }
    // Chat puts the words in its box only when asked to.
    start(() => router.push(`/sign-in?next=${encodeURIComponent(chosen.id === "chat" ? `${chosen.app}?ask=1` : chosen.app)}`));
  };

  return (
    <form
      action="/sign-in"
      method="get"
      onSubmit={(e) => {
        e.preventDefault();
        send(e.currentTarget);
      }}
      className="w-full"
    >
      <div className="flex items-end gap-2 rounded-md border border-line-strong bg-page p-2 pl-5 shadow-lift transition-[border-color] duration-150 focus-within:border-ink focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-ink">
        <label htmlFor={`${name}-words`} className="sr-only">
          What do you want to make or ask?
        </label>
        {/* No name on it, so what someone types can never end up in an address. The placeholder is read aloud and stays the same; the examples over it are only seen. */}
        <span className="home-box relative min-w-0 flex-1">
          <textarea
            id={`${name}-words`}
            ref={box}
            rows={2}
            maxLength={8_000}
            placeholder={examples[0]}
            aria-describedby={note}
            onInput={() => setEmpty(false)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            className="block max-h-44 min-h-[4.25rem] w-full resize-none bg-transparent py-2.5 text-left text-title-4 leading-normal text-ink outline-none [field-sizing:content] placeholder:text-ink-3"
          />
          <span aria-hidden className="home-examples pointer-events-none absolute inset-0 py-2.5 text-left text-title-4 leading-normal text-ink-3">
            {examples.map((words, i) => (
              <span key={words} data-on={i === example}>
                {words}
              </span>
            ))}
          </span>
        </span>
        <button
          type="submit"
          aria-label="Send"
          aria-busy={going}
          disabled={going}
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary transition-[transform,background-color] duration-150 hover:bg-primary-hover active:scale-[0.97] disabled:cursor-progress"
        >
          {going ? <span aria-hidden className="size-5 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" /> : <ArrowUpIcon size={20} weight="bold" aria-hidden />}
        </button>
      </div>

      <fieldset className={`mt-3 grid grid-cols-4 gap-1.5 min-[23rem]:gap-2 sm:flex sm:flex-wrap ${center ? "sm:justify-center" : ""}`}>
        <legend className="sr-only">Where to make it</legend>
        {places.map((p) => (
          <label
            key={p.id}
            className={`inline-flex min-h-11 cursor-pointer select-none items-center justify-center rounded-full border border-line-2 bg-page text-body font-medium min-[23rem]:text-base text-ink transition-[transform,background-color,border-color,color] duration-150 hover:border-ink has-checked:text-media-on has-focus-visible:outline-2 has-focus-visible:outline-offset-[3px] has-focus-visible:outline-accent active:scale-[0.97] sm:px-5 ${TAKES[p.id].chosen}`}
          >
            <input
              type="radio"
              id={`${name}-${p.id}`}
              name="next"
              value={p.app}
              defaultChecked={p.id === "chat"}
              onChange={() => {
                setPlace(p.id);
                setExample(0);
              }}
              className="sr-only"
            />
            {p.name}
          </label>
        ))}
      </fieldset>

      <p id={note} role="status" className={`mt-4 text-sm font-medium ${empty ? "text-ink" : "text-ink-3"} ${center ? "text-center" : ""}`}>
        {empty ? "Write what you want first, then send it." : "Start free, no card."}
      </p>
    </form>
  );
}
