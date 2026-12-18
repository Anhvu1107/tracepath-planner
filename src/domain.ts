import { z } from "zod";

const task = z.strictObject({
  id: z.int().min(1).max(30),
  title: z.string().trim().min(1).max(35),
  days: z.int().min(1).max(30),
  after: z.array(z.int().min(1).max(30)).max(29),
});
export type Task = z.infer<typeof task>;
export type State = { tasks: Task[] };
export const initial: State = {
  tasks: [
    { id: 1, title: "Discovery", days: 3, after: [] },
    { id: 2, title: "User flows", days: 4, after: [1] },
    { id: 3, title: "API contract", days: 2, after: [1] },
    { id: 4, title: "UI implementation", days: 6, after: [2, 3] },
    { id: 5, title: "Service layer", days: 5, after: [3] },
    { id: 6, title: "Integration", days: 3, after: [4, 5] },
    { id: 7, title: "Launch notes", days: 2, after: [2] },
    { id: 8, title: "Release", days: 1, after: [6, 7] },
  ],
};
export const schema = z.strictObject({ type: z.literal("save"), task });
export function report(s: State) {
  const order: Task[] = [];
  const pending = new Set<number>();
  const end = new Map<number, number>();
  // A recursion-stack hit indicates a back edge. End times are exclusive.
  function visit(id: number): number {
    const cached = end.get(id);
    if (cached !== undefined) return cached;
    if (pending.has(id))
      throw new RangeError("This dependency would create a cycle.");
    const t = s.tasks.find((x) => x.id === id);
    if (!t) throw new RangeError("Unknown predecessor.");
    pending.add(id);
    const finish = t.days + Math.max(0, ...t.after.map(visit));
    pending.delete(id);
    end.set(id, finish);
    order.push(t);
    return finish;
  }
  const duration = Math.max(0, ...s.tasks.map((t) => visit(t.id)));
  const latest = new Map<number, number>();
  for (const t of order.toReversed()) {
    const next = s.tasks.filter((x) => x.after.includes(t.id));
    latest.set(
      t.id,
      Math.min(duration, ...next.map((x) => latest.get(x.id)!)) - t.days,
    );
  }
  return {
    duration,
    rows: s.tasks.map((t) => {
      const start = end.get(t.id)! - t.days;
      return { ...t, start, slack: latest.get(t.id)! - start };
    }),
  };
}
export function apply(
  s: State,
  a: z.infer<typeof schema>,
  _revision: number,
): State {
  const t = a.task;
  if (t.id > s.tasks.length + 1 || new Set(t.after).size !== t.after.length)
    throw new RangeError("Use consecutive task IDs and unique dependencies.");
  const next = {
    tasks:
      t.id === s.tasks.length + 1 ? [...s.tasks, t] : s.tasks.with(t.id - 1, t),
  };
  report(next);
  return next;
}

// Validate persisted data before it reaches a view.
export const savedState = z
  .object({ tasks: z.array(task).min(1).max(30) })
  .refine((s) => {
    try {
      report(s);
      return s.tasks.every((t, i) => t.id === i + 1);
    } catch {
      return false;
    }
  });

export function forecast(state: State, draft: Task) {
  const checked = schema.safeParse({ type: "save", task: draft });
  if (!checked.success)
    return { ok: false as const, reason: "Enter a name and 1–30 whole days." };
  try {
    const before = report(state),
      next = report(apply(state, checked.data, 0));
    const moved = next.rows.filter(
      (row) =>
        row.id !== draft.id && row.start !== before.rows[row.id - 1]?.start,
    );
    return {
      ok: true as const,
      duration: next.duration,
      delta: next.duration - before.duration,
      moved: moved.map((t) => t.title),
    };
  } catch (e) {
    if (!(e instanceof RangeError)) throw e;
    return { ok: false as const, reason: e.message };
  }
}
