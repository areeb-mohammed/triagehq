import { useState } from "react";
import { Undo2 } from "lucide-react";
import type { Data, Decide } from "./model";
export function AuditView({ data, decide }: { data: Data; decide: Decide }) {
  const [filter, set] = useState("");
  return (
    <section className="panel">
      <input
        placeholder="Filter by issue, actor or outcome"
        value={filter}
        onChange={(e) => set(e.target.value)}
      />
      {data.log
        .filter((l) =>
          JSON.stringify(l).toLowerCase().includes(filter.toLowerCase()),
        )
        .map((l) => (
          <article key={l.seq}>
            <div className="line">
              <code>
                #{l.seq} · {new Date(l.at).toLocaleString()}
              </code>
              {l.outcome === "executed" && data.last === l.inputs.id && (
                <button onClick={() => decide(l.inputs, "undo")}>
                  <Undo2 />
                  Undo
                </button>
              )}
            </div>
            <b>
              {l.inputs.issue} · {l.inputs.kind} · {l.outcome}
            </b>{" "}
            by {l.actor}
            <pre>{l.inputs.value}</pre>
            {l.inputs.output != null && (
              <pre>{JSON.stringify(l.inputs.output)}</pre>
            )}
          </article>
        ))}
    </section>
  );
}
