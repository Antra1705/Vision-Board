import React from 'react';
import { S, uid, commit, drop, D } from '../store.js';
import { openForm, toast } from '../ui.jsx';
export function field(k, l, type = 'text', v, req = false) {
  return {
    k,
    l,
    t: Array.isArray(type) ? 'select' : type,
    o: Array.isArray(type) ? type.map((x) => (Array.isArray(x) ? x : [x, x])) : undefined,
    v,
    req,
    min: 0,
  };
}
export function Records({
  name,
  store,
  fields,
  describe,
  filter = () => true,
  validate,
  initial = {},
  empty = 'No entries yet.',
}) {
  const list = (S[store] || []).filter(filter).slice().reverse();
  function edit(row) {
    openForm({
      title: (row ? 'Edit ' : 'Add ') + name,
      fields: fields.map((f) => ({ ...f, v: row?.[f.k] ?? initial[f.k] ?? f.v })),
      save: (o) => {
        const error = validate?.(o);
        if (error) return toast(error);
        commit(
          () => {
            const items = (S[store] ??= []);
            if (row) Object.assign(row, o);
            else items.push({ ...initial, ...o, id: uid() });
          },
          'Saved',
          true,
        );
      },
      del: row && (() => commit(() => drop(S[store], row.id), 'Deleted', true)),
    });
  }
  return (
    <div className="stack">
      <div className="record-list">
        {list.map((x) => (
          <div key={x.id} className="item">
            <div className="grow">{describe(x)}</div>
            <button className="link sm" onClick={() => edit(x)}>
              Edit
            </button>
          </div>
        ))}
        {!list.length && <p className="soft sm">{empty}</p>}
      </div>
      <button className="btn ghost small" onClick={() => edit()}>
        Add {name}
      </button>
    </div>
  );
}
export const dateField = () => field('date', 'Date', 'date', D.today(), true);
export const titleField = (label) => field('title', label, 'text', '', true);
