import { reproduce, snippet } from "./repro.js";
import type { Actions } from "./actions.js";
import type { Issue } from "./github.js";
import { classify } from "./classify.js";
import { missing } from "./missing-info.js";
import { goodFirst } from "./good-first.js";
import { severity } from "./severity.js";
import { related } from "./related.js";
import { nudge, stale } from "./stale.js";
import { template } from "./templates.js";
import { draft } from "./llm.js";
export function inspect(i: Issue, all: Issue[]) {
  const text = i.title + " " + i.body,
    type = classify(i.title, i.body);
  return {
    ...i,
    type,
    missing: type === "feature" || goodFirst(text) ? [] : missing(i.body),
    severity: severity(text),
    related: related(i, all),
    stale: stale(i.updated),
    starter: goodFirst(text),
  };
}
export async function triage(a: Actions, generate: typeof draft = draft) {
  const all = a.store.issues();
  for (const row of all.filter((x) => !x.pr)) {
    const i = inspect(row, all),
      match = i.related.find(
        (x) =>
          x.duplicate &&
          all.some(
            (y) =>
              y.id === x.id &&
              (y.created < i.created ||
                (y.created === i.created && y.number < i.number)),
          ),
      )?.id;
    const labels = new Set([i.type]);
    if (i.missing.length) labels.add("needs-info");
    const extra = [
      ...(match ? ["duplicate"] : []),
      ...(i.starter ? ["good first issue"] : []),
    ];
    for (const l of [...labels, ...extra])
      if (!i.labels.includes(l)) a.propose(i.id, "label", l);
    if (
      !a.store.proposals().some((p) => p.issue === i.id && p.kind === "reply")
    ) {
      const base = template(
        i.starter && /typo|readme/i.test(i.title) ? "docs" : i.type,
        i.title,
        i.missing,
        match,
      );
      a.propose(
        i.id,
        "reply",
        await generate(base, i.title, [
          ...i.missing,
          ...(match ? [match] : []),
        ]),
        "reply",
      );
    }
    const code = snippet(i.body);
    if (code && reproduce) a.propose(i.id, "repro", code, "snippet");
    if (i.stale) a.propose(i.id, "nudge", nudge, "nudge");
  }
}
