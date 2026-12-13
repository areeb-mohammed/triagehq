// @vitest-environment jsdom
import { test, vi, expect } from "vitest";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { writeFileSync, mkdirSync } from "node:fs";
import { demo, fresh } from "../src/demo.js";
test("fixture walkthrough through React with isolated journal", async () => {
  vi.stubEnv("GROQ_API_KEY", "");
  const session = fresh();
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const result = await demo(
      session,
      url.slice(5),
      JSON.parse(String(init?.body || "{}")),
    );
    return Response.json(result);
  });
  document.body.innerHTML = '<div id="root"></div>';
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  const shot = (n: number) => {
    if (!process.env.RECORD_DEMO) return;
    mkdirSync(".tmp/frames", { recursive: true });
    writeFileSync(".tmp/frames/" + n + ".html", document.body.innerHTML);
  };
  await import("../web/src/main");
  await screen.findByText(/pending actions across/);
  const click = (text: string) =>
    fireEvent.click(screen.getByText(text, { selector: "button" }));
  click("Load fixtures");
  await screen.findByText("Load fixtures");
  expect(session.events.length).toBeGreaterThan(20);
  expect(document.querySelector(".notice")?.textContent).toContain(
    "OS version",
  );
  shot(0);
  expect(document.querySelector(".severity")?.textContent).toContain("Medium");
  expect(document.querySelector(".detail")?.textContent).toContain(
    "PR · Add pagination",
  );
  shot(11);
  const selectTitle = (title: string) =>
    fireEvent.click(screen.getByText(title, { selector: ".queue strong" }));
  selectTitle("Add keyboard shortcuts to search");
  expect(
    screen.getByText(/Keep shortcuts optional/, { selector: ".proposal p" }),
  ).toBeTruthy();
  shot(12);
  selectTitle("Fix typo in README.md");
  expect(screen.getByText("good first issue", { selector: "em" })).toBeTruthy();
  shot(13);
  selectTitle("Sidebar disappears after refresh");
  expect(screen.getByText(/Is this still happening/)).toBeTruthy();
  shot(14);
  fireEvent.click(screen.getAllByText("Review").at(-1)!);
  expect(
    screen.getByText("Stale nudge", { selector: "dialog h2" }),
  ).toBeTruthy();
  shot(15);
  fireEvent.click(screen.getByLabelText("Close"));
  selectTitle("Parser returns wrong total");
  expect(document.querySelector(".detail")?.textContent).toContain(
    "BoxLite · Unavailable",
  );
  shot(16);
  click("Tone & decisions");
  expect(screen.getByText(/Include a regression test/)).toBeTruthy();
  shot(17);
  fireEvent.click(
    screen.getByText("Approval queue", { selector: "nav button" }),
  );
  selectTitle("Export crashes on large CSV files");
  const matches = document.querySelector(".matches") as HTMLDetailsElement;
  matches.open = true;
  expect(matches.textContent).toContain("repo-b#99");
  shot(1);
  matches.open = false;
  fireEvent.click(screen.getAllByText("Review")[1]);
  await screen.findByText("Approve & run");
  shot(2);
  click("Approve & run");
  await screen.findByText("Undo last");
  shot(3);
  fireEvent.click(screen.getByLabelText("Edit Draft reply"));
  const input = screen.getByLabelText("Proposed action") as HTMLTextAreaElement;
  fireEvent.change(input, {
    target: { value: input.value + " A small sample CSV would help too." },
  });
  shot(4);
  click("Save edit");
  await screen.findByText("Edited");
  fireEvent.click(screen.getAllByLabelText("Reject Add label")[0]);
  await waitFor(() => expect(session.events.at(-1)?.outcome).toBe("rejected"));
  shot(5);
  click("Undo last");
  await waitFor(() => expect(session.events.at(-1)?.outcome).toBe("undone"));
  click("Audit log");
  expect(session.events.slice(-5).map((x) => x.outcome)).toEqual([
    "approved",
    "executed",
    "edited",
    "rejected",
    "undone",
  ]);
  shot(6);
  click("Weekly digest");
  click("Generate digest");
  await screen.findByText("Awaiting approval");
  shot(7);
  click("Changelog");
  click("Generate changelog");
  await screen.findByText(/Add pagination/);
  shot(8);
  click("Maintainer chat");
  click("What’s pending in the queue?");
  await screen.findByText(/pending proposals across/);
  shot(9);
  click("How do I run tests?");
  await screen.findByText(/npm ci followed by npm test/);
  const ask = async (q: string, expected: RegExp) => {
    fireEvent.change(screen.getByPlaceholderText("Ask a question…"), {
      target: { value: q },
    });
    click("Send");
    await screen.findByText(expected);
  };
  await ask("Where do I deploy this project?", /not covered in the docs/);
  shot(18);
  await ask("Which repos are loaded?", /repo-b · 3 issues/);
  shot(19);
  const prior = session.events.length;
  await ask("propose nudge for repo-a#283", /Nudge for repo-a#283 · proposed/);
  expect(session.events.length).toBe(prior + 1);
  expect(session.events.at(-1)?.outcome).toBe("proposed");
  shot(20);
  await waitFor(() =>
    expect(
      screen.getByText("Approval queue", { selector: "nav button" })
        .textContent,
    ).toContain("27"),
  );
  fireEvent.click(
    screen.getByText("Approval queue", { selector: "nav button" }),
  );
  selectTitle("Add keyboard shortcuts to search");
  expect(
    screen.getByText("Stale nudge", { selector: ".proposal strong" }),
  ).toBeTruthy();
  shot(21);
  expect(fresh().events.length).toBe(0);
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
}, 20000);
