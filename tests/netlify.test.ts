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
      return { modified: true };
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
