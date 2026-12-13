import { test, expect, vi, afterEach } from "vitest";
import { github, fixtures } from "../src/github.js";
import { Store } from "../src/store.js";
import { Actions } from "../src/actions.js";
import { triage, inspect } from "../src/triage.js";
import { draft } from "../src/llm.js";
import { chat } from "../src/chat.js";
import { goodFirst } from "../src/good-first.js";
import { digest } from "../src/digest.js";
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
test("offline demo", async () => {
  vi.stubEnv("GROQ_API_KEY", "");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const s = new Store(),
    a = new Actions(s, github()),
    items = fixtures();
  items.forEach((i) => s.cache(i));
  await triage(a);
  await triage(a);
  expect(fetch).not.toHaveBeenCalled();
  expect(s.log()).toHaveLength(s.proposals().length);
  const i = inspect(items[0], items);
  expect(i.related.some((r) => r.duplicate && r.id.startsWith("repo-b"))).toBe(
    true,
  );
  expect(i.related.some((r) => r.duplicate && r.id.startsWith("repo-a"))).toBe(
    true,
  );
  const reply = s.proposals().find((p) => p.kind === "reply")!;
  expect(i.missing.length).toBe(4);
  i.missing.forEach((m) => expect(reply.value).toContain(m));
  expect(digest(s).counts.Stale).toBe(2);
  expect(chat("How do I run tests?", a)).toContain("npm test");
  expect(chat("How do I deploy?", a)).toBe("not covered in the docs");
  expect(goodFirst("small security fix in app.ts")).toBe(false);
});
test("Groq errors and reflected secrets never escape", async () => {
  const key = "fake-private-value";
  vi.stubEnv("GROQ_API_KEY", key);
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockRejectedValueOnce(Error(key))
      .mockResolvedValue({
        ok: true,
        json: async () => ({ choices: [{ message: { content: key } }] }),
      }),
  );
  const log = vi.spyOn(console, "log");
  try {
    for (let n = 0; n < 2; n++)
      expect(await draft("safe", "title", [])).toBe("safe");
    const s = new Store();
    new Actions(s, github()).propose("test", "reply", key);
    expect(
      JSON.stringify([s.proposals(), s.log(), log.mock.calls]),
    ).not.toContain(key);
  } finally {
    log.mockRestore();
  }
});
