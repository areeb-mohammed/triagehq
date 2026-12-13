export function classify(title: string, body: string) {
  const text = title + " " + body;
  return /feature request|^add |^support /i.test(text)
    ? "feature"
    : /crash|fail|bug|error|fix|wrong|disappear|typo/i.test(text)
      ? "bug"
      : "needs-info";
}
