import { reproduce, snippet } from "./repro.js";
import type { TriageStore, Proposal } from "./store.js";
import { github } from "./github.js";
export const pending = (p: Proposal) =>
  ["edited", "proposed"].includes(p.state);
export class Actions {
  busy = false;
  constructor(
    public store: TriageStore,
    private adapter: ReturnType<typeof github>,
  ) {}
  propose(issue: string, kind: Proposal["kind"], value: string, slug = value) {
    const id = issue + ":" + kind + ":" + slug;
    if (!this.store.proposals().some((p) => p.id === id))
      this.store.save({ issue, id, kind, value, state: "proposed" }, "agent");
    return id;
  }
  private get(id: string) {
    const p = this.store.proposals().find((p) => p.id === id);
    if (!p) throw Error();
    return p;
  }
  last() {
    return this.store
      .log()
      .find(
        (x) =>
          x.outcome === "executed" &&
          x.inputs.kind !== "repro" &&
          ["executed", "undo-failed"].includes(this.get(x.inputs.id).state),
      )?.inputs.id;
  }
  async decide(id: string, op: string, value?: string) {
    if (this.busy) throw Error();
    this.busy = true;
    try {
      const p = this.get(id),
        i = this.store.issues().find((i) => i.id === p.issue);
      if (!i) throw Error();
      if (op === "undo" && this.last() === id && p.receipt) {
        try {
          await this.adapter.revert(i, p.kind, p.receipt, p.value);
        } catch {
          this.store.save({ ...p, state: "undo-failed" }, "human");
          throw Error();
        }
        this.store.save({ ...p, state: "undone" }, "human");
        return;
      }
      if (!pending(p)) throw Error();
      if (op === "reject")
        return this.store.save({ ...p, state: "rejected" }, "human");
      if (
        op === "edit" &&
        p.kind !== "repro" &&
        typeof value === "string" &&
        value.trim() &&
        value !== p.value &&
        value.length <= (p.kind === "label" ? 50 : 10000)
      )
        return this.store.save(
          { ...p, state: "edited", value: value.trim() },
          "human",
        );
      if (
        op !== "approve" ||
        value !== p.value ||
        (p.kind === "repro" && !reproduce)
      )
        throw Error();
      this.store.save({ ...p, state: "approved" }, "human");
      await this.execute(id);
    } finally {
      this.busy = false;
    }
  }
  private async execute(id: string) {
    const p = this.get(id),
      i = this.store.issues().find((i) => i.id === p.issue);
    if (!i || p.state !== "approved") throw Error();
    try {
      if (p.kind === "repro") {
        if (!reproduce || snippet(i.body) !== p.value) throw Error();
        p.output = await reproduce(p.value);
      } else p.receipt = await this.adapter.apply(i, p.kind, p.value, id);
    } catch {
      this.store.save({ ...p, state: "failed" }, "agent");
      throw Error();
    }
    this.store.save({ ...p, state: "executed" }, "agent");
  }
}
