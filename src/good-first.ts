export const goodFirst = (s: string) =>
  /\b(small|typo|minor|one.line)\b/i.test(s) &&
  /\b[\w-]+\.(md|tsx?|jsx?|py|css|html)\b|\b\w+\(\)|function \w+/i.test(s) &&
  !/secur|breaking|breaks? (the )?api|vulnerab|auth|cve|api change/i.test(s);
