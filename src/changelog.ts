import { history } from "./tone.js";
export function changelog() {
  const groups: Record<string, string[]> = {};
  for (const [repo, num, , type, pr, title] of history)
    (groups[type] ??= []).push(
      title + " · " + repo + "#" + num + " → PR #" + pr,
    );
  return groups;
}
