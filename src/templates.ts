import { style } from "./tone.js";
export function template(
  type: string,
  title: string,
  missing: string[],
  match?: string,
) {
  const { opening, decision } = style(type);
  const context = /export|shortcut|typo|readme/i.test(title)
    ? " " + decision
    : "";
  return (
    opening +
    (match
      ? " This looks related to " +
        match +
        ". Could you confirm it’s the same behavior?"
      : "") +
    (missing.length
      ? " Could you share your " +
        new Intl.ListFormat("en").format(missing) +
        "?"
      : !match
        ? " We’ll review this with the team."
        : "") +
    context
  );
}
