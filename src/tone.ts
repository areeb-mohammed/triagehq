import { readFileSync } from "node:fs";
export const history = JSON.parse(
  readFileSync("fixtures/maintainer/history.json", "utf8"),
) as [string, number, string, string, number, string, string, string][];
export const tone = history
  .map(
    ([, n, , type, pr, , opening, decision]) =>
      type + " (#" + n + " / PR #" + pr + "): " + opening + " " + decision,
  )
  .join("\n");
export function style(type: string) {
  const row = history.find((x) => x[3] === type);
  return { opening: row?.[6] || "Thanks!", decision: row?.[7] || "" };
}
