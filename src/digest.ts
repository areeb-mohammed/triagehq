import { pending } from "./actions.js";
import type { TriageStore } from "./store.js";
import { inspect } from "./triage.js";
export function digest(s: TriageStore) {
  const all = s.issues(),
    items = all.filter((i) => !i.pr).map((i) => inspect(i, all));
  const counts = {
    New: items.filter((i) => Date.parse(i.created) > Date.now() - 604800000)
      .length,
    Stale: items.filter((i) => i.stale).length,
    Duplicates: items.filter((i) => i.related.some((r) => r.duplicate)).length,
    "Awaiting approval": s
      .proposals()
      .filter((p) => pending(p) && items.some((i) => i.id === p.issue)).length,
  };
  return {
    counts,
    summary:
      items.length +
      " open issues across " +
      new Set(items.map((i) => i.repo)).size +
      " repositories. " +
      counts.New +
      " arrived this week. " +
      counts.Duplicates +
      " have possible matches and " +
      counts.Stale +
      " may need a follow-up.",
  };
}
