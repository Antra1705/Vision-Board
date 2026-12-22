import React from 'react';
import { D, S, Photos, commit, uid, Calc, drop } from '../store.js';
import { headBar, btn } from '../widgets.jsx';
import { blossom } from '../illustrations.jsx';
import { openForm } from '../ui.jsx';
import { stats } from './Focus.jsx';
import { field, titleField } from './Records.jsx';
export function GardenPage() {
  const t = D.today(),
    [year, set] = React.useState(S.profile.start.slice(0, 4));
  const wins = S.moments.filter((x) => x.date?.startsWith(year)),
    dreams = S.bucket.filter((x) => x.done?.startsWith?.(year)),
    goals = S.goals.filter((x) => x.result === 'yes' && x.deadline?.startsWith(year));
  const blooms = wins.length + dreams.length + goals.length;
  return (
    <>
      {headBar(
        'Sakura garden',
        'Each memory, completed dream and achieved goal due this year adds a blossom.',
        btn('Add a memory', 'editWin'),
      )}
      <div className="studio stack gap-l">
        <section className="card stack garden">
          <label className="f">
            Year
            <select value={year} onChange={(e) => set(e.target.value)}>
              {[
                ...new Set([
                  year,
                  t.slice(0, 4),
                  S.profile.start.slice(0, 4),
                  S.profile.end.slice(0, 4),
                  ...S.moments.map((x) => x.date.slice(0, 4)),
                ]),
              ]
                .sort()
                .map((y) => (
                  <option key={y}>{y}</option>
                ))}
            </select>
          </label>
          <h2>
            {year} Wrapped · {blooms} blossoms
          </h2>
          <svg viewBox="0 0 640 154" role="img" aria-label={blooms + ' blossoms'}>
            {Array.from({ length: Math.min(20, Math.max(10, blooms)) }, (_, i) => {
              const x = 35 + (i % 10) * 63 + (i > 9 ? 12 : 0),
                y = 45 + Math.sin(i * 5) * 13 + (i > 9 ? 57 : 0);
              return (
                <g key={i}>
                  <path
                    d={'M' + x + ' 154 q-18 -20 0 ' + (y - 154)}
                    fill="none"
                    stroke="var(--leaf)"
                    strokeWidth="2"
                  />
                  <g transform={'translate(' + x + ' ' + y + ') scale(.78)'}>
                    {blossom(i < blooms ? 1 : 0, false)}
                  </g>
                </g>
              );
            })}
          </svg>
          <p>
            {wins.length} memories · {dreams.length} dreams · {goals.length} goals
          </p>
          <p>
            {year + '-01-01' <= t
              ? stats(year + '-01-01', year + '-12-31' < t ? year + '-12-31' : t)
              : 'Your year is ahead.'}
          </p>
          <label className="chk">
            <input
              type="checkbox"
              checked={!!S.settings.seasons}
              onChange={(e) =>
                commit(() => {
                  S.settings.seasons = e.target.checked;
                })
              }
            />
            Seasonal colours and backgrounds · snow, petals, bubbles and leaves
          </label>
        </section>
        <section className="card stack">
          <h2>Letters to future me</h2>
          <p className="soft sm">
            Hidden until the chosen day in Bloom. The text is readable in your saved data and backups.
          </p>
          {(S.letters || []).map((x) => (
            <div key={x.id}>
              <strong>
                {x.title} · {D.long(x.date)} {x.date.slice(0, 4)}
              </strong>
              {x.date <= t ? <p style={{ whiteSpace: 'pre-wrap' }}>{x.body}</p> : <p>Sealed</p>}
              <button
                className="link"
                onClick={() => commit(() => drop(S.letters, x.id), 'Letter removed', true)}
              >
                Delete
              </button>
            </div>
          ))}
          <button
            className="btn ghost"
            onClick={() =>
              openForm({
                title: 'Write a letter',
                fields: [
                  titleField('Subject'),
                  field('date', 'Open on', 'date', D.add(t, 30), true),
                  field('body', 'Letter', 'area', '', true),
                ],
                save: (o) => commit(() => (S.letters ??= []).push({ ...o, id: uid() }), 'Letter saved', true),
              })
            }
          >
            Write a letter
          </button>
        </section>
        <section className="card stack">
          <h2>Monthly album</h2>
          <div className="album">
            {Array.from({ length: 12 }, (_, i) => {
              const m = year + '-' + String(i + 1).padStart(2, '0');
              return (
                <div key={m}>
                  <strong>{D.fmt(m + '-01', { month: 'short' })}</strong>
                  {wins
                    .filter((x) => x.date.startsWith(m) && Photos.url[x.photo])
                    .map((x) => (
                      <figure key={x.id}>
                        <img src={Photos.url[x.photo]} alt={x.title} />
                        <figcaption>{x.title}</figcaption>
                      </figure>
                    ))}
                  {btn('Add photo', 'monthPhoto', 'link small', m)}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </>
  );
}
