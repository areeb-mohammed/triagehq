import type { Issue } from "../../src/github";
import type { Proposal, Store } from "../../src/store";
export type P = Proposal;
export type Item = Issue & {
  missing: string[];
  severity: string;
  related: { id: string; title: string; reason: string; duplicate: boolean }[];
  stale: boolean;
};
export type Data = {
  issues: Item[];
  proposals: P[];
  log: ReturnType<Store["log"]>;
  last?: string;
  mode: string;
  repro: boolean;
  groq?: boolean;
  notice?: string;
  tone: string;
  repos: string[];
};
export type Decide = (p: P, op: string, value?: string) => Promise<boolean>;
export const pending = (p: P) => ["proposed", "edited"].includes(p.state);
export const names = {
  reply: "Draft reply",
  label: "Add label",
  repro: "Run snippet",
  nudge: "Stale nudge",
};
export async function api(path: string, body?: object) {
  const res = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Steward": "1" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (!res.ok) throw Error("Request failed. Refresh and check the audit log.");
  return res.json();
}
