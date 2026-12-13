import {
  ArrowUpRight,
  MessageSquare,
  Tag,
  Terminal,
  Clock3,
  Copy,
  TriangleAlert,
  ChevronDown,
  GitPullRequest,
  FileQuestion,
  Check,
  Pencil,
  X,
  Link2,
} from "lucide-react";
import { names, pending, type Item, type P, type Decide } from "./model";
const icons = {
  reply: MessageSquare,
  label: Tag,
  nudge: Clock3,
  repro: Terminal,
};
export function IssueDetail({
  i,
  all,
  review,
  decide,
  select,
  repro,
  generate,
  busy,
  notice,
}: {
  i: Item;
  all: P[];
  review: (p: P) => void;
  decide: Decide;
  select: (id: string) => void;
  repro: boolean;
  generate?: (id: string) => Promise<boolean>;
  busy: boolean;
  notice?: string;
}) {
  const list = all
    .filter((p) => p.issue === i.id)
    .sort(
      (a, b) =>
        ["reply", "label", "nudge", "repro"].indexOf(a.kind) -
        ["reply", "label", "nudge", "repro"].indexOf(b.kind),
    );
  const waiting = list.filter(pending);
  const link = (id: string, title: string) => {
    const [repo, n] = id.split("#");
    return repo.includes("/") ? (
      <a
        href={"https://github.com/" + repo + "/issues/" + n}
        target="_blank"
        rel="noreferrer"
      >
        {title}
        <ArrowUpRight />
      </a>
    ) : (
      <button className="plain" onClick={() => select(id)}>
        {title}
        <ArrowUpRight />
      </button>
    );
  };
  return (
    <section className="detail panel">
      <div className="line">
        <code>{link(i.id, i.id)}</code>
        <small className="severity">
          <TriangleAlert />
          Suggested severity · {i.severity}
        </small>
      </div>
      <h2>{i.title}</h2>
      <div className="by">
        <b>{i.author.slice(0, 2).toUpperCase()}</b>
        {i.author}
        <span>
          opened{" "}
          {new Date(i.created).toLocaleDateString("en", {
            day: "numeric",
            month: "short",
          })}
        </span>
      </div>
      <p>{i.body}</p>
      {i.missing.length > 0 && (
        <div className="notice">
          <FileQuestion />
          <div>
            <strong>Missing information</strong>
            <div>{i.missing.join(" · ")}</div>
          </div>
        </div>
      )}
      {i.related.some((r) => r.duplicate) && (
        <details className="matches">
          <summary>
            <Copy />
            Possible duplicates{" "}
            <span>{i.related.filter((r) => r.duplicate).length}</span>
            <ChevronDown />
          </summary>
          {i.related
            .filter((r) => r.duplicate)
            .map((r) => (
              <p key={r.id}>
                {link(r.id, r.id + " · " + r.title)}
                <br />
                <small>{r.reason}</small>
              </p>
            ))}
        </details>
      )}
      <hr />
      <h3>
        Proposed actions <span>{waiting.length}</span>
      </h3>
      {waiting.map((p) => {
        const Icon = icons[p.kind];
        return (
          <article key={p.id} className="proposal">
            <div className="line">
              <strong>
                <Icon />
                {names[p.kind]} {p.kind === "label" && <em>{p.value}</em>}{" "}
                {p.state === "edited" && <small>Edited</small>}
              </strong>
              <div className="controls">
                <button
                  title="Reject"
                  aria-label={"Reject " + names[p.kind]}
                  onClick={() => decide(p, "reject")}
                >
                  <X />
                </button>
                {p.kind !== "repro" && (
                  <button
                    title="Edit"
                    aria-label={"Edit " + names[p.kind]}
                    onClick={() => review(p)}
                  >
                    <Pencil />
                  </button>
                )}
                <button className="primary" onClick={() => review(p)}>
                  <Check />
                  Review
                </button>
              </div>
            </div>
            {p.kind !== "label" && <p>{p.value}</p>}
            {p.kind === "reply" &&
              p.state === "proposed" &&
              (p.source || generate) && (
                <div className="line" style={{ marginTop: 12 }}>
                  <small>
                    {p.source ? "Groq draft · awaiting review" : "Template"}
                  </small>
                  {!p.source && generate && (
                    <button disabled={busy} onClick={() => generate(p.id)}>
                      Draft with Groq
                    </button>
                  )}
                </div>
              )}
            {p.kind === "reply" && notice && <p role="status">{notice}</p>}
          </article>
        );
      })}
      {list
        .filter((p) => !pending(p))
        .map((p) => (
          <article key={p.id}>
            {names[p.kind]} · {p.state}
            <pre>{p.value}</pre>
            {p.output != null && <pre>{JSON.stringify(p.output, null, 2)}</pre>}
          </article>
        ))}
      <h3>
        <Link2 />
        Related work
      </h3>
      {i.related.map((r) => (
        <p key={r.id}>
          <GitPullRequest /> {link(r.id, r.id + " · " + r.title)}
          <br />
          <small>{r.reason}</small>
        </p>
      ))}
      {!i.related.length && <small>No matching issues or pull requests.</small>}
      <p>
        <Terminal /> BoxLite · {repro ? "Local runtime" : "Unavailable"}
      </p>
    </section>
  );
}
