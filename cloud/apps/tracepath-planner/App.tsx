import { useCanEdit } from "../../shared/AccountPanel";
import type { Props } from "./main";

import { useState } from "react";
import { ChartGantt, Plus, ArrowRight, Clock } from "lucide-react";
import { forecast, report, type Task } from "./domain";
function Editor({
  task,
  state,
  send,
  onSave,
  saving,
}: Props & { task: Task; onSave: () => void }) {
  const [draft, edit] = useState(task);
  const [days, change] = useState(String(task.days));
  const estimate = forecast(state, { ...draft, days: +days });
  return (
    <form
      className="panel stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await send({ type: "save", task: { ...draft, days: +days } }))
          onSave();
      }}
    >
      <h2>{task.title ? "Edit task" : "New task"}</h2>
      <label>
        Task name
        <input
          className="full"
          value={draft.title}
          maxLength={35}
          required
          onChange={(e) => edit({ ...draft, title: e.target.value })}
        />
      </label>
      <label>
        Duration in days
        <input
          className="full"
          type="number"
          min="1"
          max="30"
          required
          value={days}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <b>Starts after</b>
      <div className="links">
        {state.tasks
          .filter((t) => t.id !== draft.id)
          .map((t) => (
            <label className="row" key={t.id}>
              <input
                type="checkbox"
                checked={draft.after.includes(t.id)}
                onChange={(e) =>
                  edit({
                    ...draft,
                    after: e.target.checked
                      ? [...draft.after, t.id]
                      : draft.after.filter((id) => id !== t.id),
                  })
                }
              />
              {t.title}
            </label>
          ))}
      </div>
      <section className="impact" role="status">
        {estimate.ok ? (
          <>
            <b>Projected finish · Day {estimate.duration}</b>
            <p>
              {estimate.delta
                ? (estimate.delta > 0 ? "+" : "") + estimate.delta + " days"
                : "No change to release"}
            </p>
            {!!estimate.moved.length && (
              <small>Start shifts · {estimate.moved.join(", ")}</small>
            )}
          </>
        ) : (
          <b>{estimate.reason}</b>
        )}
      </section>
      <button className="primary" disabled={saving || !estimate.ok}>
        Save task <ArrowRight />
      </button>
    </form>
  );
}
export default function App({ state, send, saving }: Props) {
  const readOnly = !useCanEdit();
  const [id, set] = useState(4);
  const plan = report(state);
  const [detail, zoom] = useState(false);
  const task = state.tasks.find((t) => t.id === id) ?? {
    id: state.tasks.length + 1,
    title: "",
    days: 1,
    after: [],
  };
  return (
    <main className="stack">
      <header className="spread">
        <div className="brand">
          <ChartGantt />
          Tracepath
        </div>
        <span className="kicker">Workspace &nbsp; / &nbsp; Release 1.0</span>
      </header>
      <div className="spread">
        <div>
          <h1>Launch timeline</h1>
          <p className="muted">
            Select a task to edit its estimate or prerequisites.
          </p>
        </div>
        <button disabled={state.tasks.length >= 30} onClick={() => set(0)}>
          <Plus />
          Add task
        </button>
      </div>
      <div className="layout">
        <section className="panel stack">
          <div className="spread">
            <h2 className="row">
              <Clock size={19} />
              {plan.duration} days
            </h2>
            <div className="row">
              <span className="pill">Critical path</span>
              <span className="pill slack">Has slack</span>
            </div>
          </div>
          <button
            className="zoom"
            aria-pressed={detail}
            onClick={() => zoom(!detail)}
          >
            {detail ? "Fit timeline" : "Expand daily view"}
          </button>
          <div className={detail ? "scroll" : "scroll compact"}>
            <div
              className="chart"
              style={{ minWidth: Math.max(550, plan.duration * 25 + 210) }}
            >
              <div className="line head">
                <span>Activity</span>
                <div className="overview">
                  <small>Day 1</small>
                  <small>Day {plan.duration}</small>
                </div>
                <div className="scale">
                  {Array.from({ length: plan.duration }, (_, i) => (
                    <small key={i}>{i + 1}</small>
                  ))}
                </div>
                <span>Slack</span>
              </div>
              {plan.rows.map((t) => (
                <button
                  key={t.id}
                  className="line"
                  aria-pressed={t.id === id}
                  onClick={() => set(t.id)}
                >
                  <span>
                    {t.title}
                    <small className="timing">
                      Days {t.start + 1}–{t.start + t.days}
                    </small>
                  </span>
                  <span
                    className="track"
                    style={{ backgroundSize: 100 / plan.duration + "% 100%" }}
                  >
                    <i
                      className={t.slack ? "slack" : ""}
                      style={{
                        left: (100 * t.start) / plan.duration + "%",
                        width: (100 * t.days) / plan.duration + "%",
                      }}
                    >
                      {t.days}d
                    </i>
                  </span>
                  <small>{t.slack}d</small>
                </button>
              ))}
            </div>
          </div>
          <small>
            Zero slack means a delay pushes the release date back. All
            dependencies are finish-to-start.
          </small>
        </section>
        <Editor
          task={task}
          key={JSON.stringify(task)}
          state={state}
          send={send}
          saving={readOnly || saving}
          onSave={() => set(task.id)}
        />
      </div>
    </main>
  );
}
