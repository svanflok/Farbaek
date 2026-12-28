import { PlusIcon } from "@phosphor-icons/react/ssr";
import { HOME_FAQ } from "@/components/marketing/faq";
import { SHELL } from "@/components/site/shell";
import { HOME_TITLE } from "@/components/ui/titles";
import { CONTACT } from "@/config/contact";
import { SECTION } from "./kit";

/** The questions people ask, one open at a time (`name` makes the browser close the others), with no script. */
export function Questions() {
  return (
    <section aria-labelledby="faq-title" className={SECTION}>
      <div className={`${SHELL} grid gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="faq-title" className={HOME_TITLE}>
            Common questions
          </h2>
          <p className="mt-5 text-base text-ink-2">
            Something else?{" "}
            <a href={`mailto:${CONTACT.hello}`} className="inline-flex min-h-11 items-center font-semibold text-ink underline decoration-line-strong underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-ink">
              Write to us
            </a>
          </p>
        </div>
        <div className="border-t border-line">
          {HOME_FAQ.map((item) => (
            <details key={item.q} name="home-questions" data-web-purchase={item.webOnly ? "" : undefined} className="home-question group border-b border-line">
              <summary className="flex min-h-[4.5rem] cursor-pointer list-none items-center justify-between gap-6 py-5 text-[clamp(1.125rem,1.6vw,1.375rem)] font-semibold leading-snug tracking-[-0.02em] text-ink [&::-webkit-details-marker]:hidden">
                {item.q}
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full transition-colors duration-150 group-hover:bg-surface-raised">
                  <PlusIcon size={20} weight="bold" aria-hidden className="transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-open:rotate-45 motion-reduce:transition-none" />
                </span>
              </summary>
              <p className="home-answer-text max-w-[62ch] pb-7 text-base leading-relaxed text-ink-2">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
