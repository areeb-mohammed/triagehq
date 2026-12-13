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
export async function demo(
  session: Session,
  path: string,
  body: { op?: string; id?: string; value?: string; q?: string } = {},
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
  if (!events.length || path === "load") await triage(a);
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
  };
}
