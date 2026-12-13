import type { TriageStore, Proposal } from "./store.js";
import { fixtures, github, type Issue } from "./github.js";
import { clean } from "./config.js";
import { Actions } from "./actions.js";
import { triage, inspect } from "./triage.js";
import { tone } from "./tone.js";
import { chat } from "./chat.js";
import { digest } from "./digest.js";
import { changelog } from "./changelog.js";

export type Session = {
  items: Issue[];
  events: ReturnType<TriageStore["log"]>;
};
export function fresh(): Session {
  return { items: fixtures(), events: [] };
}
export type Polish = (
  base: string,
  title: string,
  required: string[],
) => Promise<string>;
export async function demo(
  session: Session,
  path: string,
  body: { op?: string; id?: string; value?: string; q?: string } = {},
  polish?: Polish,
) {
  const { events, items } = session;
  const records = new Map(events.map((x) => [x.inputs.id, x.inputs]));
  const store: TriageStore = {
    issues: () => items,
    log: () => events.slice().reverse(),
    proposals: () => [...records.values()],
    save(p: Proposal, actor) {
      const inputs = clean({ ...p });
      events.push({
        seq: events.length + 1,
        at: new Date().toISOString(),
        inputs,
        actor,
        outcome: p.state,
      });
      records.set(p.id, inputs);
    },
  };
  const a = new Actions(store, github());
  if (!events.length || path === "load") await triage(a, async (base) => base);
  let notice: string | undefined;
  if (path === "draft") {
    const p = records.get(body.id || "");
    const issue = items.find((i) => i.id === p?.issue);
    if (
      !p ||
      !issue ||
      p.kind !== "reply" ||
      p.state !== "proposed" ||
      p.source ||
      !polish
    )
      throw Error();
    // Only pristine server-created templates may be sent to the model.
    const required = [
      ...inspect(issue, items).missing,
      ...(p.value.match(/repo-[ab]#\d+/g) || []),
    ];
    const value = await polish(p.value, issue.title, required);
    if (value !== p.value) store.save({ ...p, source: "Groq", value }, "agent");
    else
      notice =
        "No new AI draft available. The original template is still ready for review.";
  }
  if (path === "decision") {
    if (!body.id || !body.op || records.get(body.id)?.kind === "repro")
      throw Error();
    await a.decide(body.id, body.op, body.value);
  }
  if (path === "chat") return { answer: chat(String(body.q || ""), a) };
  if (path === "reports")
    return { digest: digest(store), changelog: changelog() };
  return {
    issues: items.map((i) => inspect(i, items)),
    proposals: store.proposals(),
    log: store.log(),
    last: a.last(),
    mode: "fixture",
    repos: ["repo-a", "repo-b"],
    tone,
    repro: false,
    groq: !!polish,
    notice,
  };
}
