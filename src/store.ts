import Database from "better-sqlite3";
import { audit } from "./audit.js";
import type { Issue } from "./github.js";
import { clean } from "./config.js";
export type Proposal = {
  id: string;
  issue: string;
  kind: "label" | "reply" | "nudge" | "repro";
  value: string;
  source?: "Groq";
  state:
    | "proposed"
    | "edited"
    | "approved"
    | "executed"
    | "rejected"
    | "undone"
    | "failed"
    | "undo-failed";
  receipt?: string;
  output?: unknown;
};
export type TriageStore = Pick<Store, "issues" | "proposals" | "log" | "save">;
export class Store {
  db: Database.Database;
  constructor(file = ":memory:") {
    this.db = new Database(file);
    this.db
      .exec(`CREATE TABLE IF NOT EXISTS issues(id TEXT PRIMARY KEY,json TEXT);
 CREATE TABLE IF NOT EXISTS proposals(id TEXT PRIMARY KEY,json TEXT);
 CREATE TABLE IF NOT EXISTS audit(seq INTEGER PRIMARY KEY,at TEXT,actor TEXT,inputs TEXT,outcome TEXT);
 CREATE TRIGGER IF NOT EXISTS immutable BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT,'immutable'); END;
 CREATE TRIGGER IF NOT EXISTS permanent BEFORE DELETE ON audit BEGIN SELECT RAISE(ABORT,'immutable'); END;`);
  }
  cache(i: Issue) {
    this.db
      .prepare("INSERT OR REPLACE INTO issues VALUES(?,?)")
      .run(i.id, JSON.stringify(clean(i)));
  }
  private list<T>(table: string): T[] {
    return (
      this.db
        .prepare("SELECT json FROM " + table + " ORDER BY rowid")
        .all() as { json: string }[]
    ).map((x) => JSON.parse(x.json));
  }
  issues() {
    return this.list<Issue>("issues");
  }
  proposals() {
    return this.list<Proposal>("proposals");
  }
  log() {
    return (
      this.db.prepare("SELECT * FROM audit ORDER BY seq DESC").all() as {
        seq: number;
        inputs: string;
        outcome: string;
        actor: string;
        at: string;
      }[]
    ).map((x) => ({ ...x, inputs: JSON.parse(x.inputs) as Proposal }));
  }
  save(p: Proposal, actor: "human" | "agent") {
    this.db.transaction(() => {
      const safe = clean(p);
      this.db
        .prepare(
          "INSERT INTO proposals VALUES(?,?) ON CONFLICT(id) DO UPDATE SET json=excluded.json",
        )
        .run(p.id, JSON.stringify(safe));
      audit(this.db, safe, actor);
    })();
  }
}
