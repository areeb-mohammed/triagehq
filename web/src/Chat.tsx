import { useState } from "react";
import { api } from "./model";
export function Chat({ refresh }: { refresh: () => void }) {
  const [history, set] = useState<string[]>([]),
    [q, ask] = useState("");
  async function send(question: string) {
    if (!question.trim()) return;
    const { answer } = await api("chat", { q: question });
    set((h) => [...h, question, answer]);
    ask("");
    refresh();
  }
  return (
    <section className="panel">
      <h3>Ask IssueSteward</h3>
      <p>
        Explore the queue, audit history, repositories or contributor docs. To
        suggest a follow-up, type “propose nudge for repo-a#281”.
      </p>
      {[
        "What’s pending in the queue?",
        "Show recent audit events",
        "How do I run tests?",
      ].map((x) => (
        <button key={x} onClick={() => send(x)}>
          {x}
        </button>
      ))}
      {history.map((h, j) => (
        <article key={j}>
          <strong>{j % 2 ? "IssueSteward" : "You"}</strong>
          <p>{h}</p>
        </article>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(q);
        }}
      >
        <input
          value={q}
          placeholder="Ask a question…"
          onChange={(e) => ask(e.target.value)}
        />
        <button className="primary">Send</button>
      </form>
    </section>
  );
}
