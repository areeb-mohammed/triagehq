import { useState } from "react";
import { api } from "./model";
export function Digest({ changes }: { changes: boolean }) {
  const [result, set] = useState<{
    digest: { counts: Record<string, number>; summary: string };
    changelog: Record<string, string[]>;
  }>();
  return (
    <section className="panel">
      <div className="line">
        <b>
          {changes
            ? "Linked fixture issues and pull requests"
            : "Last 7 days and current backlog"}
        </b>
        <button
          className="primary"
          onClick={async () => set(await api("reports"))}
        >
          Generate {changes ? "changelog" : "digest"}
        </button>
      </div>
      {result &&
        (changes ? (
          Object.entries(result.changelog).map(([type, lines]) => (
            <article key={type}>
              <h3>{type}</h3>
              {lines.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </article>
          ))
        ) : (
          <>
            <p>{result.digest.summary}</p>
            {Object.entries(result.digest.counts).map(([k, v]) => (
              <article key={k} className="line">
                {k}
                <strong>{v}</strong>
              </article>
            ))}
          </>
        ))}
    </section>
  );
}
