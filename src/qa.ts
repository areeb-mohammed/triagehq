import { readFileSync } from "node:fs";
const docs = ["CONTRIBUTING.md", "FAQ.md"].flatMap((file) =>
  readFileSync("fixtures/docs/" + file, "utf8")
    .split("## ")
    .slice(1)
    .map((s) => {
      const [question, ...answer] = s.trim().split("\n");
      return { question, answer: answer.join("\n") + " (" + file + ")" };
    }),
);
const words = (s: string) =>
  (
    s
      .toLowerCase()
      .replace(/\bpr\b/g, "pull request")
      .match(/[a-z]+/g) || []
  )
    .filter(
      (w) =>
        ![
          "how",
          "what",
          "which",
          "do",
          "i",
          "can",
          "the",
          "a",
          "are",
          "is",
          "to",
          "you",
          "my",
          "please",
          "for",
          "should",
        ].includes(w),
    )
    .map((w) => w.replace(/s$/, ""));
export function qa(q: string) {
  const terms = words(q);
  return (
    (terms.length &&
      docs.find((d) => terms.every((w) => words(d.question).includes(w)))
        ?.answer) ||
    "not covered in the docs"
  );
}
