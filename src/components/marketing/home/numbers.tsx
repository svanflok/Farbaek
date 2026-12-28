import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { SHELL } from "@/components/site/shell";
import RUN from "@/content/security-eval-run.json";
import { TRIAL, getPlan } from "@/core/billing/catalog";
import { OWASP_RISKS, coverageFor, runTotals, type EvalRun } from "@/core/security-eval/catalog";
import { QUIET, QUIET_ARROW, SECTION } from "./kit";

const run = RUN as EvalRun;

/** What the recorded run and the plans say, never typed in: a new run or a new trial length changes this with it. */
export function homeFacts(): readonly { figure: string; words: string }[] {
  const totals = runTotals(run);
  const agentic = OWASP_RISKS.filter((r) => r.list === "agentic-2026");
  const tested = agentic.filter((r) => coverageFor(r.id, run).state === "tested").length;
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(run.ranAt));
  return [
    { figure: `${totals.passed} of ${totals.scenarios}`, words: `attack scenarios passed in our latest run, ${day}` },
    { figure: `${tested} of ${agentic.length}`, words: "OWASP agentic risks tested" },
    { figure: `${TRIAL.lengthDays} days`, words: `of ${getPlan(TRIAL.basePlan).name} to try, no card` },
  ];
}

/** Three figures, read as three sentences. */
export function Numbers() {
  return (
    <section aria-labelledby="numbers-title" className={SECTION}>
      <div className={SHELL}>
        <h2 id="numbers-title" className="sr-only">
          What we test, and how long you can try it
        </h2>
        <ul className="border-t border-line">
          {homeFacts().map((fact) => (
            <li key={fact.words} className="grid items-baseline gap-x-16 gap-y-2 border-b border-line py-7 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:py-9">
              <span className="tabular whitespace-nowrap text-[clamp(3rem,6vw,5.5rem)] font-semibold leading-none tracking-[-0.05em] text-ink">{fact.figure}</span>
              <span className="max-w-[26ch] text-[clamp(1.25rem,2vw,1.75rem)] font-medium leading-tight tracking-[-0.02em] text-ink-2">{fact.words}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-col gap-x-8 gap-y-1 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-ink-3">These are Farbaek&apos;s own tests, not an outside audit.</p>
          <Link href="/security" className={QUIET}>
            Read the latest run
            <ArrowRightIcon size={16} weight="bold" aria-hidden className={QUIET_ARROW} />
          </Link>
        </div>
      </div>
    </section>
  );
}
