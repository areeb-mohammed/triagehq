import type Database from "better-sqlite3";
import type { Proposal } from "./store.js";
export function audit(
  db: Database.Database,
  p: Proposal,
  actor: "human" | "agent",
) {
  db.prepare("INSERT INTO audit(at,actor,inputs,outcome) VALUES(?,?,?,?)").run(
    new Date().toISOString(),
    actor,
    JSON.stringify(p),
    p.state,
  );
}
