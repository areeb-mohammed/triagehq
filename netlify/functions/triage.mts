import { getStore } from "@netlify/blobs";
import { draft } from "../../src/llm.js";
import { createHash, randomUUID } from "node:crypto";
import { demo, fresh, type Session } from "../../src/demo.js";
import { clean, env } from "../../src/config.js";
export const config = { path: ["/health", "/api/*"] };
// Identical fixture prompts share one attempt per hour across all visitors.
async function fixtureDraft(base: string, title: string, required: string[]) {
  try {
    const cache = getStore({ name: "steward-groq-v1", consistency: "strong" });
    const key = createHash("sha256")
      .update(JSON.stringify([base, title, required, env.GROQ_MODEL]))
      .digest("hex");
    const previous = await cache.getWithMetadata(key, { type: "json" });
    const now = Date.now();
    if (previous && previous.data.until > now)
      return previous.data.value || base;
    const pending = { until: now + 3600000, value: "" };
    const lock = await cache.setJSON(
      key,
      pending,
      previous ? { onlyIfMatch: previous.etag } : { onlyIfNew: true },
    );
    if (!lock.modified) return base;
    const value = await draft(base, title, required);
    await cache.setJSON(
      key,
      {
        ...pending,
        value,
        until: value === base ? now + 60000 : pending.until,
      },
      { onlyIfMatch: lock.etag },
    );
    return value;
  } catch {
    return base;
  }
}
export default async function handler(req: Request) {
  const path = new URL(req.url).pathname;
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (path === "/health")
    return Response.json({ ok: true, mode: "fixture" }, { headers });
  const name = path.slice(5);
  if (!["state", "reports", "chat", "decision", "load", "draft"].includes(name))
    return new Response(null, { status: 404 });
  const post = ["chat", "decision", "load", "draft"].includes(name);
  if (
    post
      ? req.method !== "POST" || req.headers.get("X-Steward") !== "1"
      : req.method !== "GET"
  )
    return new Response(null, { status: 405 });
  try {
    const existing = req.headers
      .get("cookie")
      ?.match(/(?:^|; *)__Host-steward=([a-f0-9-]{36})(?:;|$)/)?.[1];
    const key = existing || randomUUID();
    if (!existing)
      headers.set(
        "Set-Cookie",
        "__Host-steward=" +
          key +
          "; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=604800",
      );
    const blobs = getStore({ name: "steward-demo-v1", consistency: "strong" });
    const previous = existing
      ? await blobs.getWithMetadata(key, { type: "json" })
      : null;
    const session: Session = previous?.data ?? fresh();
    const start = session.events.length;
    const result = await demo(
      session,
      name,
      post ? await req.json() : {},
      env.GROQ_API_KEY ? fixtureDraft : undefined,
    );
    if (start !== session.events.length) {
      const write = await blobs.setJSON(
        key,
        session,
        previous ? { onlyIfMatch: previous.etag } : { onlyIfNew: true },
      );
      if (!write.modified) throw Error();
    }
    return Response.json(clean(result), { headers });
  } catch {
    return Response.json(
      { error: "Unable to save. Reload the queue." },
      { status: 409, headers },
    );
  }
}
