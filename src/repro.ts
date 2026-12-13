import { resolve } from "node:path";
import { env } from "./config.js";
export function snippet(body: string) {
  return /\x60{3}(js|javascript|py|python)\s*\r?\n([\s\S]*?)\x60{3}/i.exec(
    body,
  )?.[0];
}
async function local() {
  if (
    env.RENDER ||
    env.NETLIFY ||
    env.AWS_LAMBDA_FUNCTION_NAME ||
    env.BOXLITE_DISABLED === "1" ||
    process.platform === "win32"
  )
    return;
  try {
    const name = "@boxlite-ai/boxlite";
    const { SimpleBox, JsBoxlite } = await import(name);
    const runtime = new JsBoxlite({ homeDir: resolve("data/boxlite") });
    await runtime.metrics();
    return async (value: string) => {
      const python = /^\x60{3}py/i.test(value);
      const box = new SimpleBox({
        runtime,
        image: python ? "python:3.12-alpine" : "node:22-alpine",
        network: { outbound: { mode: "disabled" } },
      });
      try {
        const code = value.slice(value.indexOf("\n") + 1, -3);
        const { stdout, stderr, exitCode } = await box.exec(
          "sh",
          "-c",
          'ulimit -f 64; timeout 10 "$1" "$2" "$3" >/tmp/out 2>/tmp/err; rc=$?; cat /tmp/out; cat /tmp/err >&2; exit $rc',
          "run",
          python ? "python" : "node",
          python ? "-c" : "-e",
          code,
        );
        return { stdout, stderr, exitCode };
      } finally {
        await box.stop();
      }
    };
  } catch {
    return;
  }
}
export const reproduce = await local();
