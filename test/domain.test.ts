import { test } from "node:test";
import assert from "node:assert/strict";
import * as d from "../src/domain";

test("a merge waits for the longest branch", () => {
  const { duration, rows } = d.report(d.initial);
  assert.equal(duration, 17);
  assert.equal(rows[5].start, 13);
  assert.equal(rows[4].slack, 3);
});
test("disconnected tasks can have slack", () => {
  const next = d.apply(
    d.initial,
    { type: "save", task: { id: 9, title: "Promo", days: 4, after: [] } },
    1,
  );
  assert.equal(d.report(next).rows[8].slack, 13);
});
test("delaying a noncritical task within slack does not delay release", () => {
  const s = d.apply(
    d.initial,
    { type: "save", task: { ...d.initial.tasks[4], days: 8 } },
    1,
  );
  assert.equal(d.report(s).duration, 17);
});
test("invalid edges and direct cycles fail", () => {
  for (const id of [9, 1])
    assert.throws(() =>
      d.apply(
        d.initial,
        { type: "save", task: { ...d.initial.tasks[0], after: [id] } },
        1,
      ),
    );
});

test("stored snapshots reject malformed state", () => {
  assert.ok(d.savedState.safeParse(d.initial).success);
  assert.equal(d.savedState.safeParse({}).success, false);
});

test("a draft shows downstream start changes without mutating the committed plan", () => {
  const draft = d.forecast(d.initial, { ...d.initial.tasks[3], days: 8 });
  assert.deepEqual(draft, {
    ok: true,
    duration: 19,
    delta: 2,
    moved: ["Integration", "Release"],
  });
  assert.equal(d.report(d.initial).duration, 17);
  assert.equal(
    d.forecast(d.initial, { ...d.initial.tasks[0], after: [8] }).ok,
    false,
  );
});
