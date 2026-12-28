import { MAIN_SPACES } from "@/components/site/spaces";
import { PromptForm, type PromptPlace } from "./prompt-form";

const PLACES = MAIN_SPACES.map((s) => ({ id: s.id as PromptPlace["id"], name: s.name, app: s.app }));

/** The homepage's box, with the four spaces it can send to: the same list the header, the footer and the app's Home read. */
export function PromptBox({ name, center }: { name: string; center?: boolean }) {
  return <PromptForm places={PLACES} name={name} center={center} />;
}
