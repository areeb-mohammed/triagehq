import { GitFork, ChevronDown, CircleDot } from "lucide-react";
import { names, type Item, type P } from "./model";
export function Queue({
  items,
  list,
  selected,
  select,
}: {
  items: Item[];
  list: P[];
  selected?: string;
  select: (id: string) => void;
}) {
  return (
    <div className="queue panel">
      {[...new Set(items.map((i) => i.repo))].map((repo) => {
        const group = items.filter((i) => i.repo === repo);
        return (
          <details open key={repo}>
            <summary>
              <GitFork />
              {repo}
              <span>{group.length}</span>
              <ChevronDown />
            </summary>
            {group.map((i) => {
              const actions = list.filter((p) => p.issue === i.id);
              return (
                <button
                  key={i.id}
                  className={"issue " + (selected === i.id ? "selected" : "")}
                  onClick={() => select(i.id)}
                >
                  <div className="line">
                    <code>
                      <CircleDot /> #{i.number}
                    </code>
                    <small>
                      {Math.floor(
                        (Date.now() - Date.parse(i.updated)) / 86400000,
                      )}
                      d ago
                    </small>
                  </div>
                  <strong>{i.title}</strong>
                  <div className="tags">
                    {[
                      ...new Set(
                        actions.map((p) =>
                          p.kind === "label" ? p.value : names[p.kind],
                        ),
                      ),
                    ].map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                </button>
              );
            })}
          </details>
        );
      })}
      {!items.length && <p>No matching issues.</p>}
    </div>
  );
}
