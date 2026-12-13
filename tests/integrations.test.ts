import { test, expect, vi, afterEach } from "vitest";
import { mkdirSync, writeFileSync } from "node:fs";
import { Actions } from "../src/actions.js";
import { Store } from "../src/store.js";
import { fixtures, github } from "../src/github.js";
import { draft } from "../src/llm.js";
import { triage } from "../src/triage.js";
import { reproduce } from "../src/repro.js";

vi.mock("../src/repro.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/repro.js")>()),
  reproduce: vi.fn(async () => ({
    stdout: "0.30000000000000004\n",
    stderr: "",
    exitCode: 0,
  })),
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function record(id: number, rows: [string, string][]) {
  if (!process.env.RECORD_DEMO) return;
  mkdirSync(".tmp/frames", { recursive: true });
  writeFileSync(".tmp/frames/" + id + ".json", JSON.stringify(rows));
}

test("Octokit sends the approved label and reverses it over a mock transport", async () => {
  const calls: string[] = [];
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    calls.push(init.method + "  " + path + (init.body ? "\n" + init.body : ""));
    return Response.json(init.method === "GET" ? { labels: [] } : []);
  });
  vi.stubGlobal("fetch", fetch);
  const s = new Store(),
    a = new Actions(s, github("test-only"));
  const i = {
    ...fixtures()[0],
    repo: "example/repo-a",
    id: "example/repo-a#284",
  };
  s.cache(i);
  const id = a.propose(i.id, "label", "bug");
  expect(calls).toHaveLength(0);
  await a.decide(id, "approve", "bug");
  expect(calls[1]).toContain("POST  /repos/example/repo-a/issues/284/labels");
  expect(calls[1]).toContain('"bug"');
  await a.decide(id, "undo");
  expect(calls[2]).toContain(
    "DELETE  /repos/example/repo-a/issues/284/labels/bug",
  );
  record(22, [
    ["Before approval", "No GitHub requests"],
    ["Check existing labels", calls[0]],
    ["After approval", calls[1]],
    ["After undo", calls[2]],
  ]);
});
test("Groq reply validation and fallback with a mock endpoint", async () => {
  vi.stubEnv("NETLIFY", "");
  vi.stubEnv("AWS_LAMBDA_FUNCTION_NAME", "");
  vi.stubEnv("GROQ_API_KEY", "test-only");
  const base =
    "Thanks for the report! Could you share your OS version and app version?";
  const polished =
    "Thanks for the report! Which OS version and app version were you using when the export froze?";
  const mock = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ choices: [{ message: { content: polished } }] }),
    )
    .mockResolvedValueOnce(
      Response.json({
        choices: [
          {
            message: { content: "Thanks for the report! Please tell us more." },
          },
        ],
      }),
    )
    .mockRejectedValueOnce(Error());
  vi.stubGlobal("fetch", mock);
  const run = () =>
    draft(base, "CSV export freezes", ["OS version", "app version"]);
  const accepted = await run(),
    incomplete = await run(),
    offline = await run();
  expect([accepted, incomplete, offline]).toEqual([polished, base, base]);
  record(23, [
    ["Template", base],
    ["Mock Groq reply accepted", accepted],
    ["Missing required fields", "Discarded the incomplete reply"],
    ["Connection failure", offline],
  ]);
});
test("mock local runner requires approval and saves all output", async () => {
  const i = fixtures().find((i) => i.number === 279)!;
  const s = new Store(),
    a = new Actions(s, github());
  s.cache(i);
  vi.stubEnv("GROQ_API_KEY", "");
  await triage(a);
  const p = s.proposals().find((p) => p.kind === "repro")!;
  expect(reproduce).not.toHaveBeenCalled();
  await a.decide(p.id, "approve", p.value);
  expect(reproduce).toHaveBeenCalledOnce();
  const event = s.log()[0];
  expect(event.inputs.output).toEqual({
    stdout: "0.30000000000000004\n",
    stderr: "",
    exitCode: 0,
  });
  record(24, [
    ["Fixture snippet", p.value],
    [
      "Audit history",
      s
        .log()
        .filter((l) => l.inputs.id === p.id)
        .reverse()
        .map((l) => l.outcome)
        .join("   →   "),
    ],
    [
      "Simulated result attached to proposal",
      JSON.stringify(event.inputs.output, null, 2),
    ],
  ]);
});
