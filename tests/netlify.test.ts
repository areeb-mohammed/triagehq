import { test, expect, vi } from "vitest";
import handler from "../netlify/functions/triage.mts";
const db = new Map<string, { data: unknown; etag: string }>();
vi.mock("@netlify/blobs", () => ({
  getStore: () => ({
    getWithMetadata: async (k: string) => structuredClone(db.get(k)),
    setJSON: async (
      k: string,
      data: unknown,
      opts: { onlyIfMatch?: string },
    ) => {
      if (db.get(k)?.etag !== opts.onlyIfMatch) return { modified: false };
      db.set(k, { data: structuredClone(data), etag: crypto.randomUUID() });
      return { modified: true, etag: db.get(k)!.etag };
    },
  }),
}));
test("function isolates visitors and rejects conflicting writes", async () => {
  vi.stubEnv("GROQ_API_KEY", "");
  const call = (path: string, cookie = "", body?: object) =>
    handler(
      new Request("https://demo.example/" + path, {
        headers: { cookie, "X-Steward": "1" },
        method: body ? "POST" : "GET",
        body: JSON.stringify(body),
      }),
    );
  expect((await call("health")).ok).toBe(true);
  const res = await call("api/state"),
    cookie = res.headers.get("Set-Cookie")!.split(";")[0];
  const { proposals, log } = await res.json();
  const { id, value } = proposals[0];
  const responses = await Promise.all([
    call("api/decision", cookie, { id, value, op: "approve" }),
    call("api/decision", cookie, { id, value, op: "reject" }),
  ]);
  expect(responses.map((x) => x.status).sort()).toEqual([200, 409]);
  expect((await (await call("api/state")).json()).log.length).toBe(log.length);
  expect(
    (await (await call("api/state", cookie)).json()).log.length,
  ).toBeGreaterThan(log.length);
  vi.unstubAllEnvs();
});

test("Netlify only polishes original templates, caches replies and requires fresh approval", async () => {
  const key = "private-test-key";
  vi.stubEnv("NETLIFY", "true");
  vi.stubEnv("GROQ_API_KEY", key);
  const mock = vi.fn(async (_url: string, init: RequestInit) => {
    const { base } = JSON.parse(
      JSON.parse(init.body as string).messages[1].content,
    );
    return Response.json({
      choices: [
        {
          message: {
            content: base.replace("Could you share", "Can you share"),
          },
        },
      ],
    });
  });
  vi.stubGlobal("fetch", mock);
  const call = async (path: string, cookie = "", body?: object) =>
    handler(
      new Request("https://demo.example/api/" + path, {
        headers: { cookie, "X-Steward": "1" },
        method: body ? "POST" : "GET",
        body: JSON.stringify(body),
      }),
    );
  try {
    const initial = await call("state");
    const cookie = initial.headers.get("set-cookie")!.split(";")[0];
    const state = await initial.json();
    expect(state.groq).toBe(true);
    expect(mock).not.toHaveBeenCalled();
    const reply = state.proposals.find(
      (p: { kind: string }) => p.kind === "reply",
    );
    const { id, value } = reply;
    const updated = await (
      await call("draft", cookie, { id, value: "untrusted edit" })
    ).json();
    expect(updated.log.length).toBe(state.log.length + 1);
    expect(updated.log[0].inputs.source).toBe("Groq");
    expect(updated.log[0].outcome).toBe("proposed");
    expect(JSON.stringify(updated)).not.toContain(key);
    expect(mock.mock.calls[0][1].body).not.toContain("untrusted edit");
    expect(
      (await call("decision", cookie, { id, value, op: "approve" })).status,
    ).toBe(409);
    const other = (await call("state")).headers
      .get("set-cookie")!
      .split(";")[0];
    expect(
      (await (await call("draft", other, { id })).json()).log[0].inputs.source,
    ).toBe("Groq");
    expect(mock).toHaveBeenCalledTimes(1);
    const edit = state.proposals.find(
      (p: { kind: string; id: string }) => p.kind === "reply" && p.id !== id,
    );
    await call("decision", cookie, {
      id: edit.id,
      op: "edit",
      value: "private text",
    });
    expect((await call("draft", cookie, { id: edit.id })).status).toBe(409);
    expect(mock).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
});
