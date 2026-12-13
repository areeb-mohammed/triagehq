export function severity(text: string) {
  return /security|data loss|corrupt|outage/i.test(text)
    ? "High"
    : /crash|freez|fail|wrong|disappear/i.test(text)
      ? "Medium"
      : "Low";
}
