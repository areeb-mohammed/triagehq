import { useRef, useEffect, useState } from "react";
import { X, Check } from "lucide-react";
import { names, type P, type Decide } from "./model";
export function ApprovalDrawer({
  p,
  close,
  decide,
  busy,
}: {
  p: P;
  close: () => void;
  decide: Decide;
  busy: boolean;
}) {
  const [v, set] = useState(p.value),
    ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const changed = v !== p.value;
  async function act(op: string) {
    if (await decide(p, op, v)) close();
  }
  return (
    <dialog ref={ref} onCancel={close}>
      <div className="line">
        <strong>Review proposal</strong>
        <button onClick={close} aria-label="Close">
          <X />
        </button>
      </div>
      <code>{p.issue}</code>
      <h2>{names[p.kind]}</h2>
      <textarea
        aria-label="Proposed action"
        readOnly={p.kind === "repro"}
        rows={p.kind === "label" ? 2 : 9}
        value={v}
        onChange={(e) => set(e.target.value)}
      />
      <h4>Proposed changes</h4>
      <pre>
        {changed
          ? "- " + p.value
          : "  " +
            (p.kind === "label"
              ? "Existing labels stay in place"
              : p.kind === "repro"
                ? "No GitHub changes"
                : "New comment")}
        <br />+ {v}
      </pre>
      <div className="line">
        <button disabled={busy} onClick={() => act("reject")}>
          Reject
        </button>
        <button
          className="primary"
          disabled={busy || !v.trim()}
          onClick={() => act(changed ? "edit" : "approve")}
        >
          <Check />
          {changed ? "Save edit" : "Approve & run"}
        </button>
      </div>
    </dialog>
  );
}
