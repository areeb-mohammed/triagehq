import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import {
  Inbox,
  History,
  Newspaper,
  GitPullRequest,
  MessagesSquare,
  BookOpen,
  RefreshCw,
  Search,
  Box,
  Undo2,
  ChevronRight,
  SlidersHorizontal,
  Layers3,
  FolderGit2,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "@fontsource/jetbrains-mono/latin-400.css";
import "./style.css";
import { api, pending, type Data, type P, type Decide } from "./model";
import { Queue } from "./Queue";
import { IssueDetail } from "./IssueDetail";
import { ApprovalDrawer } from "./ApprovalDrawer";
import { AuditView } from "./AuditView";
import { Digest } from "./Digest";
import { Chat } from "./Chat";
const pages = [
  "Approval queue",
  "Audit log",
  "Weekly digest",
  "Changelog",
  "Maintainer chat",
  "Tone & decisions",
];
const icons = [
  Inbox,
  History,
  Newspaper,
  GitPullRequest,
  MessagesSquare,
  BookOpen,
];
function App() {
  const [data, set] = useState<Data>(),
    [tab, go] = useState(0),
    [id, choose] = useState(""),
    [query, search] = useState(""),
    [kind, filter] = useState(""),
    [repo, scope] = useState(""),
    [review, open] = useState<P>(),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [history, show] = useState("");
  async function request(path = "state", body?: object) {
    wait(true);
    warn("");
    try {
      set(await api(path, body));
      return true;
    } catch {
      warn(
        "Could not complete request. Check configuration and audit history.",
      );
      set(await api("state").catch(() => data));
      return false;
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    request();
  }, []);
  const decide: Decide = async (p, op, value) =>
    request("decision", { id: p.id, op, value });
  if (!data) return <p>{error || "Loading queue…"}</p>;
  const list = data.proposals.filter(
    (p) => pending(p) && data.issues.some((i) => i.id === p.issue),
  );
  const items = data.issues.filter(
    (i) =>
      (!repo || i.repo === repo) &&
      [i.title, i.id, i.author, i.body]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (kind === "all" ||
        list.some((p) => p.issue === i.id && (!kind || kind === p.kind))),
  );
  if (kind) items.sort((a, b) => a.repo.localeCompare(b.repo));
  const item = items.find((i) => i.id === id) || items[0];
  const last = data.proposals.find((p) => p.id === data.last);
  function select(key: string) {
    if (!data?.issues.some((i) => i.id === key)) {
      show(key);
      return;
    }
    if (!items.some((i) => i.id === key)) {
      scope("");
      filter("all");
      search("");
    }
    choose(key);
    show("");
    if (innerWidth < 850)
      setTimeout(() => document.querySelector(".detail")?.scrollIntoView(), 10);
  }
  return (
    <>
      <aside>
        <div className="brand">
          <i>
            <Layers3 />
          </i>
          IssueSteward
        </div>
        <nav>
          {pages.map((name, j) => {
            const Icon = icons[j];
            return (
              <div key={name}>
                {[0, 2, 4].includes(j) && (
                  <h4>
                    {j === 0 ? "Workspace" : j === 2 ? "Reports" : "Assistant"}
                  </h4>
                )}
                <button
                  className={tab === j ? "active" : ""}
                  onClick={() => go(j)}
                >
                  <Icon />
                  {name}
                  {!j && <span>{list.length}</span>}
                </button>
              </div>
            );
          })}
        </nav>
        <footer>
          <div className="status">
            <Box />
            BoxLite <small>{data.repro ? "Local" : "Unavailable"}</small>
          </div>
          <div className="user">
            <b>IS</b>
            <div>
              Maintainer<small>Admin</small>
            </div>
          </div>
        </footer>
      </aside>
      <main>
        <header>
          <div>
            <FolderGit2 />
            Triage HQ <ChevronRight /> <strong>{pages[tab]}</strong>
          </div>
          <div className="mode">
            <i />
            {data.mode === "fixture" ? "Fixture mode" : "Live GitHub"}
          </div>
        </header>
        <div className="body">
          <div className="line title">
            <h1>{pages[tab]}</h1>
            {!tab && (
              <button onClick={() => request("load", {})} disabled={busy}>
                <RefreshCw />
                {busy
                  ? "Loading…"
                  : data.mode === "fixture"
                    ? "Load fixtures"
                    : "Sync GitHub"}
              </button>
            )}
          </div>
          {error && <p role="alert">{error}</p>}
          {!tab && (
            <>
              <div className="subtitle">
                {list.length} pending actions across{" "}
                {new Set(list.map((p) => p.issue)).size} issues
              </div>
              <div className="toolbar">
                <label>
                  <Search />
                  <input
                    placeholder="Search issues…"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
                <label>
                  <FolderGit2 />
                  <select
                    aria-label="Repository"
                    value={repo}
                    onChange={(e) => scope(e.target.value)}
                  >
                    <option value="">All repositories</option>
                    {data.repos.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <SlidersHorizontal />
                  <select
                    aria-label="Action type"
                    value={kind}
                    onChange={(e) => filter(e.target.value)}
                  >
                    <option value="">All actions</option>
                    <option value="label">Labels</option>
                    <option value="reply">Replies</option>
                    <option value="nudge">Nudges</option>
                    <option value="repro">Reproduction</option>
                    <option value="all">All issues incl. reviewed</option>
                  </select>
                </label>
                {last && (
                  <button onClick={() => decide(last, "undo")}>
                    <Undo2 />
                    Undo last
                  </button>
                )}
              </div>
              <div className="split">
                <Queue
                  items={items}
                  selected={item?.id}
                  list={list}
                  select={select}
                />
                {item && (
                  <IssueDetail
                    i={item}
                    all={data.proposals.filter((p) => p.issue === item.id)}
                    decide={decide}
                    review={open}
                    select={select}
                    repro={data.repro}
                    generate={
                      data.groq ? (id) => request("draft", { id }) : undefined
                    }
                    busy={busy}
                    notice={data.notice}
                  />
                )}
              </div>
            </>
          )}
          {tab === 1 && <AuditView data={data} decide={decide} />}
          {(tab === 2 || tab === 3) && <Digest key={tab} changes={tab === 3} />}
          {tab === 4 && <Chat refresh={() => request()} />}
          {tab === 5 && (
            <section className="panel">
              <h3>Maintainer patterns</h3>
              <p>
                Start with thanks. Match the greeting to the report and keep the
                next step specific.
              </p>
              {data.tone.split("\n").map((t) => (
                <article key={t}>{t}</article>
              ))}
            </section>
          )}
          {review && (
            <ApprovalDrawer
              p={review}
              busy={busy}
              close={() => open(undefined)}
              decide={decide}
            />
          )}
          {history && (
            <div className="toast">
              {history} ·{" "}
              {data.tone
                .split("\n")
                .find((t) => t.includes("#" + history.split("#")[1]))}
              <button onClick={() => show("")}>Dismiss</button>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
