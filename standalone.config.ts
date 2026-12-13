import { defineConfig } from "vite";
import { readFileSync } from "node:fs";

const files = [
  "repo-a/issues.json",
  "repo-b/issues.json",
  "maintainer/history.json",
  "docs/FAQ.md",
  "docs/CONTRIBUTING.md",
];
const fixtures = Object.fromEntries(
  files.map((file) => [
    "fixtures/" + file,
    readFileSync("fixtures/" + file, "utf8"),
  ]),
);
export default defineConfig({
  root: "web",
  build: { outDir: "../.tmp/public", emptyOutDir: true },
  plugins: [
    {
      name: "fixture-only",
      enforce: "pre",
      resolveId(id, from) {
        if (!from) return;
        if (id === "node:fs") return "\0fixtures";
        if (id === "./config.js") return "\0offline";
        if (id === "./repro.js") return "\0disabled";
        if (id === "./llm.js") return "\0templates";
        if (id === "@octokit/rest") return "\0no-github";
      },
      load(id) {
        if (id === "\0fixtures")
          return (
            "const files=" +
            JSON.stringify(fixtures) +
            ";export const readFileSync=key=>files[key]"
          );
        if (id === "\0offline") return "export const clean=x=>x,env={}";
        if (id === "\0disabled")
          return "export const reproduce=undefined,snippet=()=>undefined";
        if (id === "\0templates") return "export const draft=async base=>base";
        if (id === "\0no-github")
          return "export class Octokit{constructor(){throw Error()}}";
      },
      transform(code, id) {
        if (!id.endsWith("/web/src/model.ts")) return;
        const index = code.indexOf("export async function api(");
        if (index < 0) throw Error("Missing API entry");
        return (
          code.slice(0, index) +
          `
 import {fresh,demo} from '../../src/demo'
 export async function api(path:string,body?:object){
 const key='issuesteward-demo-v1'
 const session=JSON.parse(localStorage.getItem(key)||'null')||fresh()
 const result=await demo(session,path,body)
 localStorage.setItem(key,JSON.stringify(session))
 return result
 }`
        );
      },
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "health.json",
          source: '{"ok":true,"mode":"fixture"}',
        });
        this.emitFile({
          type: "asset",
          fileName: "_redirects",
          source: "/health /health.json 200\n",
        });
        this.emitFile({
          type: "asset",
          fileName: "_headers",
          source:
            "/*\n  Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'\n",
        });
      },
    },
  ],
});
