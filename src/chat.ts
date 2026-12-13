import { pending, type Actions } from "./actions.js";
import { qa } from "./qa.js";
import { nudge } from "./stale.js";
export function chat(q: string, a: Actions) {
  const s = a.store,
    items = s.issues().filter((i) => !i.pr);
  if (/^propose (a )?nudge (for )?/i.test(q)) {
    const i = items.find((x) => q.endsWith(x.id));
    if (!i)
      return "Use the full issue reference, e.g. propose nudge for repo-a#281.";
    const id = a.propose(i.id, "nudge", nudge, "nudge");
    return (
      "Nudge for " +
      i.id +
      " · " +
      s.proposals().find((p) => p.id === id)?.state
    );
  }
  if (/audit|last action/i.test(q))
    return (
      s
        .log()
        .slice(0, 5)
        .map(
          (x) =>
            x.actor +
            " " +
            x.outcome +
            " " +
            x.inputs.kind +
            " on " +
            x.inputs.issue,
        )
        .join("\n") || "No events yet."
    );
  if (/queue|pending|approval|awaiting/i.test(q)) {
    const ps = s.proposals().filter(pending);
    return (
      ps.length +
      " pending proposals across " +
      new Set(ps.map((p) => p.issue)).size +
      " issues. " +
      ps.filter((p) => p.kind === "label").length +
      " are label changes."
    );
  }
  if (/\brepos?(itories|itory)?\b/i.test(q))
    return (
      [...new Set(items.map((i) => i.repo))]
        .map(
          (r) =>
            r + " · " + items.filter((i) => i.repo === r).length + " issues",
        )
        .join("\n") || "No repositories loaded."
    );
  return qa(q);
}
