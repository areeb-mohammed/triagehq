import { Octokit } from "@octokit/rest";
import { readFileSync } from "node:fs";
import { clean } from "./config.js";
export interface Issue {
  id: string;
  repo: string;
  number: number;
  title: string;
  body: string;
  author: string;
  created: string;
  updated: string;
  labels: string[];
  pr?: boolean;
}
export function fixtures(): Issue[] {
  return ["repo-a", "repo-b"].flatMap((repo) =>
    JSON.parse(readFileSync("fixtures/" + repo + "/issues.json", "utf8")).map(
      (x: Issue & { days: number }) => {
        const date = new Date(Date.now() - x.days * 86400000).toISOString();
        return {
          ...x,
          repo,
          id: repo + "#" + x.number,
          created: date,
          updated: date,
          labels: [],
        };
      },
    ),
  );
}
export function github(token?: string) {
  const api = token
    ? new Octokit({
        auth: token,
        log: { debug() {}, info() {}, warn() {}, error() {} },
        request: { timeout: 15000 },
      }).rest.issues
    : null;
  const simulated = new Set<string>();
  function target(i: Issue) {
    const [owner, repo] = i.repo.split("/");
    return { owner, repo, issue_number: i.number };
  }
  return {
    simulated,
    async load(repos: string[]) {
      if (!api) return fixtures();
      return clean(
        (
          await Promise.all(
            repos.map(async (name) => {
              const [owner, repo] = name.split("/");
              return (
                await api.listForRepo({
                  owner,
                  repo,
                  state: "open",
                  per_page: 100,
                })
              ).data.map((x) => ({
                repo: name,
                id: name + "#" + x.number,
                number: x.number,
                title: x.title,
                body: x.body || "",
                author: x.user?.login || "unknown",
                created: x.created_at,
                updated: x.updated_at,
                labels: x.labels.map((l) =>
                  typeof l === "string" ? l : l.name || "",
                ),
                pr: !!x.pull_request,
              }));
            }),
          )
        ).flat(),
      );
    },
    async apply(i: Issue, kind: string, value: string, id: string) {
      if (!api) {
        simulated.add(id);
        return id;
      }
      const t = target(i);
      if (kind === "label") {
        const current = await api.get(t);
        if (
          current.data.labels.some(
            (l) =>
              (typeof l === "string" ? l : l.name)?.toLowerCase() ===
              value.toLowerCase(),
          )
        )
          throw Error();
        await api.addLabels({ ...t, labels: [value] });
        return value;
      }
      return String((await api.createComment({ ...t, body: value })).data.id);
    },
    async revert(i: Issue, kind: string, receipt: string, value: string) {
      if (!api) {
        simulated.delete(receipt);
        return;
      }
      const t = target(i);
      if (kind === "label") await api.removeLabel({ ...t, name: receipt });
      else {
        const comment_id = Number(receipt);
        if ((await api.getComment({ ...t, comment_id })).data.body !== value)
          throw Error();
        await api.deleteComment({ ...t, comment_id });
      }
    },
  };
}
