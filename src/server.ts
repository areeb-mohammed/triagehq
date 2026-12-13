import "./local-env.js";
import express from "express";
import { mkdirSync } from "node:fs";
import { createHash, timingSafeEqual } from "node:crypto";
import { env, mode, repos, clean } from "./config.js";
import { github } from "./github.js";
import { Store } from "./store.js";
import { Actions } from "./actions.js";
import { triage, inspect } from "./triage.js";
import { chat } from "./chat.js";
import { changelog } from "./changelog.js";
import { digest } from "./digest.js";
import { tone } from "./tone.js";
import { reproduce } from "./repro.js";
const app = express(),
  adapter = github(env.GITHUB_TOKEN);
const hash = (s: string) => createHash("sha256").update(s).digest();
mkdirSync("data", { recursive: true });
const store = new Store(
    "data/" +
      mode +
      "-" +
      hash(repos.join(",")).toString("hex").slice(0, 12) +
      ".db",
  ),
  actions = new Actions(store, adapter);
let loading = false;
async function load() {
  if (loading || actions.busy || !repos.length) throw Error();
  loading = true;
  try {
    const rows = await adapter.load(repos);
    store.db.transaction(() => {
      store.db.exec("DELETE FROM issues");
      rows.forEach((i) => store.cache(i));
    })();
    await triage(actions);
  } finally {
    loading = false;
  }
}
app.get("/health", (_, res) => {
  res.json({ ok: true, mode });
});
app.use((req, res, next) => {
  res.set({
    "Cache-Control": "no-store",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy":
      "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
  });
  if (mode === "live" && (!env.ADMIN_PASSWORD || !repos.length)) {
    res.status(503).send("Configure REPOS and ADMIN_PASSWORD for live use.");
    return;
  }
  if (
    env.ADMIN_PASSWORD &&
    !timingSafeEqual(
      hash(req.get("authorization") || ""),
      hash(
        "Basic " +
          Buffer.from("admin:" + env.ADMIN_PASSWORD).toString("base64"),
      ),
    )
  ) {
    res.set("WWW-Authenticate", 'Basic realm="IssueSteward"').sendStatus(401);
    return;
  }
  if (req.method === "POST" && req.get("X-Steward") !== "1") {
    res.sendStatus(403);
    return;
  }
  next();
});
app.use(express.json());
function state() {
  const all = store.issues();
  return clean({
    issues: all.map((i) => inspect(i, all)),
    proposals: store
      .proposals()
      .filter((p) => all.some((i) => i.id === p.issue)),
    log: store.log(),
    last: actions.last(),
    mode,
    repos,
    tone,
    repro: !!reproduce,
  });
}
app.get("/api/state", (_, res) => {
  res.json(state());
});
app.post("/api/load", async (_, res) => {
  await load();
  res.json(state());
});
app.post("/api/decision", async (req, res) => {
  if (loading) throw Error();
  const { id, op, value } = req.body;
  await actions.decide(id, op, value);
  res.json(state());
});
app.post("/api/chat", (req, res) => {
  if (loading || typeof req.body.q !== "string") throw Error();
  res.json(clean({ answer: chat(req.body.q, actions) }));
});
app.get("/api/reports", (_, res) => {
  res.json(clean({ digest: digest(store), changelog: changelog() }));
});
app.use(express.static("web/dist"));
app.use(((err, req, res, next) => {
  res.status(409).json({ error: "Request failed" });
}) as express.ErrorRequestHandler);
if (mode === "fixture" && !env.GROQ_API_KEY && !store.issues().length)
  await load();
app.listen(Number(env.PORT || 3000), env.RENDER ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("IssueSteward ready · " + mode),
);
