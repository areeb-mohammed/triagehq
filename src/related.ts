import type { Issue } from "./github.js";
import { history } from "./tone.js";
import { similarity } from "./duplicates.js";
export function related(i: Issue, items: Issue[]) {
  const closed = items.some((x) => x.repo.includes("/"))
    ? []
    : history.flatMap(([repo, n, title, , pr, t]) => [
        { id: repo + "#" + n, title, pr: false },
        { id: repo + "#" + pr, title: t, pr: true },
      ]);
  return [...items, ...closed]
    .filter((x) => x.id !== i.id)
    .map((x) => {
      const match = similarity(i.title, x.title);
      return {
        ...match,
        id: x.id,
        title: (x.pr ? "PR · " : "") + x.title,
        duplicate: !x.pr && match.duplicate,
      };
    })
    .filter((x) => x.score >= 0.1)
    .sort((a, b) => b.score - a.score);
}
