import { newId } from "./id";
import { useEffect, useState } from "react";
import type { Simulation } from "./physics";
import { validate, type Project } from "./data";
import { snapshot, Compare } from "./Compare";
import { displayName, useText } from "./i18n";
import type { Apply } from "./Assistant";

type Entry = {
  id: string;
  parent?: string;
  name: string;
  date: number;
  p: Project;
};
function transact(put: Entry[] = [], remove?: string) {
  return new Promise<Entry[]>((resolve, reject) => {
    const req = indexedDB.open("RealityOS.history", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("points", { keyPath: "id" });
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction("points", "readwrite"),
        store = tx.objectStore("points");
      for (const e of put) store.put(e);
      if (remove) store.delete(remove);
      const rows = store.getAll();
      tx.oncomplete = () => {
        db.close();
        resolve(rows.result.sort((a, b) => b.date - a.date));
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
export function Timelines({
  sim,
  i,
  apply,
}: {
  sim: Simulation;
  i: number;
  apply: Apply;
}) {
  const tr = useText(),
    p = sim.project;
  const [rows, set] = useState<Entry[]>([]),
    [chosen, select] = useState<string[]>([]),
    [err, error] = useState(""),
    [busy, lock] = useState(true),
    [comps, show] = useState<Project[]>([]);
  const [name, rename] = useState(
    displayName(p, tr) + " · " + new Date().toLocaleTimeString(),
  );
  function failed() {
    error(tr("Storage unavailable. Export JSON instead."));
  }
  useEffect(() => {
    transact()
      .then((a) => {
        set(a);
        const entry = a.find((x) => x.id === p.timeline);
        if (entry?.parent && a.some((x) => x.id === entry.parent))
          select([entry.parent]);
      })
      .catch(failed)
      .finally(() => lock(false));
  }, []);
  function saveRecord() {
    const found = rows.find((a) => a.id === p.timeline);
    if (!found) return [];
    return [{ ...found, p: structuredClone(p), date: Date.now() }];
  }
  async function fork() {
    lock(true);
    error("");
    try {
      const q = snapshot(sim),
        id = newId(),
        parent = newId();
      const original = {
        id: parent,
        parent: p.timeline,
        name: tr("Original") + " · " + displayName(p, tr),
        date: Date.now(),
        p: { ...q, timeline: parent },
      };
      const copy = { ...q, timeline: id, customName: true, name: name.trim() };
      const child = {
        id,
        parent,
        name: copy.name,
        date: Date.now() + 1,
        p: copy,
      };
      await transact([...saveRecord(), original, child]);
      apply(copy, false, i);
    } catch (e) {
      if (
        e instanceof Error &&
        [
          "Before impact",
          "Invalid experiment",
          "Invalid object dimensions or properties",
        ].includes(e.message)
      )
        error(tr(e.message));
      else failed();
    } finally {
      lock(false);
    }
  }
  async function open(e: Entry) {
    try {
      await transact(saveRecord());
      apply(validate(e.p), false, 0);
    } catch {
      failed();
    }
  }
  async function compare() {
    try {
      const saved = await transact(saveRecord());
      set(saved);
      const list = chosen
        .map((id) => saved.find((x) => x.id === id))
        .filter(Boolean)
        .map((e) => ({ ...validate(e!.p), name: e!.name }));
      if (list.length) show([...list, { ...p, name: displayName(p, tr) }]);
    } catch {
      failed();
    }
  }
  return (
    <>
      <p>{tr("Branch hint")}</p>
      <div className="compareBar">
        <input
          className="rename"
          aria-label={tr("Branch name")}
          maxLength={96}
          value={name}
          onChange={(e) => rename(e.target.value)}
        />
        <button
          className="chosen"
          disabled={busy || !name.trim()}
          onClick={fork}
        >
          {tr("Branch")} ·{" "}
          {((p.offset ?? 0) + sim.frames[sim.index].t).toFixed(3)} s
        </button>
        {p.timeline && (
          <button
            disabled={busy}
            onClick={() => transact(saveRecord()).then(set).catch(failed)}
          >
            {tr("Save")}
          </button>
        )}
        <button disabled={busy || !chosen.length} onClick={compare}>
          {tr("Compare")}
        </button>
      </div>
      {err && <p role="alert">{err}</p>}
      {comps.length > 1 && (
        <Compare
          key={comps.map((x) => x.timeline).join()}
          p={p}
          i={0}
          alternatives={comps}
        />
      )}
      <div className="historyList">
        {rows.map((e) => (
          <div key={e.id} className="historyRow">
            <input
              aria-label={tr("Compare") + " " + e.name}
              type="checkbox"
              checked={chosen.includes(e.id)}
              disabled={
                e.id === p.timeline ||
                (!chosen.includes(e.id) && chosen.length >= 3)
              }
              onChange={(ev) => {
                show([]);
                select(
                  ev.target.checked
                    ? [...chosen, e.id]
                    : chosen.filter((v) => v !== e.id),
                );
              }}
            />
            <div>
              <strong>{e.name}</strong>
              <small>
                {tr(e.p.mode)} · {(e.p.offset ?? 0).toFixed(3)} s ·{" "}
                {e.p.g.toFixed(2)} m/s² · {new Date(e.date).toLocaleString()}
              </small>
              {e.parent && (
                <small>
                  {" "}
                  ↳ {rows.find((v) => v.id === e.parent)?.name ?? "—"}
                </small>
              )}
            </div>
            <button disabled={p.timeline === e.id} onClick={() => open(e)}>
              {tr("Open")}
            </button>
            <button
              disabled={p.timeline === e.id}
              onClick={() => {
                if (window.confirm(tr("Delete") + " " + e.name + "?"))
                  transact([], e.id)
                    .then((a) => {
                      set(a);
                      show([]);
                      select(chosen.filter((v) => v !== e.id));
                      show([]);
                    })
                    .catch(failed);
              }}
            >
              {tr("Delete")}
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

