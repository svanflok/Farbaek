import { SHELL } from "@/components/site/shell";
import { HOME_TITLE } from "@/components/ui/titles";
import { PromptBox } from "./prompt-box";
import { SECTION } from "./kit";

/** The hero's box again, once someone has read the page. */
export function LastBox() {
  return (
    <section aria-labelledby="last-title" className={`${SECTION} pb-[4.5rem] md:pb-28 lg:pb-36`}>
      <div className={SHELL}>
        <h2 id="last-title" className={`mx-auto max-w-[14ch] text-center ${HOME_TITLE}`}>
          What do you want to make first?
        </h2>
        <div className="mx-auto mt-8 max-w-[44rem] md:mt-10">
          <PromptBox name="last" center />
        </div>
      </div>
    </section>
  );
}
