import dotenv from "dotenv";
dotenv.config({ quiet: true });
export const env = process.env;
export const mode = env.GITHUB_TOKEN ? "live" : "fixture";
export const repos =
  mode === "live"
    ? (env.REPOS || "")
        .split(",")
        .map((x) => x.trim())
        .filter((x) => /^[\w.-]+\/[\w.-]+$/.test(x))
    : ["repo-a", "repo-b"];
export function clean<T>(value: T): T {
  let s = JSON.stringify(value);
  for (const key of [env.GROQ_API_KEY, env.GITHUB_TOKEN, env.ADMIN_PASSWORD])
    if (key) s = s.split(JSON.stringify(key).slice(1, -1)).join("[redacted]");
  return JSON.parse(s);
}
