import { test, expect, vi } from "vitest";
import { Store } from "../src/store.js";
import { Actions } from "../src/actions.js";
import { fixtures, github } from "../src/github.js";
export function setup() {
  const s = new Store(),
    g = github(),
    a = new Actions(s, g),
    i = fixtures()[0];
  s.cache(i);
  const id = a.propose(i.id, "label", "bug");
  return { s, g, a, id };
}
test("stored approval required", async () => {
  const { a, id, g } = setup();
  await expect((a as any).execute(id)).rejects.toThrow();
  await expect(a.decide(id, "approve", "other")).rejects.toThrow();
  expect(g.simulated.size).toBe(0);
});
test("exact audit history", async () => {
  const { s, a, id } = setup();
  await a.decide(id, "edit", "docs");
  await a.decide(id, "approve", "docs");
  expect(
    s
      .log()
      .reverse()
      .map((x) => x.outcome),
  ).toEqual(["proposed", "edited", "approved", "executed"]);
  expect(() => s.db.exec("DELETE FROM audit")).toThrow();
});
test("reject and undo preserve remote state", async () => {
  const { a, s, id, g } = setup();
  await a.decide(id, "reject");
  await expect(a.decide(id, "approve", "bug")).rejects.toThrow();
  expect(g.simulated.size).toBe(0);
  const next = a.propose(s.issues()[0].id, "reply", "hello");
  await a.decide(next, "approve", "hello");
  expect(g.simulated.size).toBe(1);
  await a.decide(next, "undo");
  expect(g.simulated.size).toBe(0);
  expect(s.log().map((l) => l.outcome)).toEqual([
    "undone",
    "executed",
    "approved",
    "proposed",
    "rejected",
    "proposed",
  ]);
});
test("without token only fixture adapter runs", async () => {
  const spy = vi.spyOn(globalThis, "fetch");
  try {
    const g = github();
    expect((await g.load(["outside/repo"]))[0].repo).toBe("repo-a");
    expect(spy).not.toHaveBeenCalled();
  } finally {
    spy.mockRestore();
  }
});
