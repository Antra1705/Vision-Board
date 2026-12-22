import React from 'react';
import { S, D, num, commit } from '../store.js';
import { Cloud } from '../cloud.js';
import { field as f, Records, titleField, dateField } from './Records.jsx';
import { openForm, toast } from '../ui.jsx';
const mean = (values) => values.reduce((n, v) => n + v, 0) / values.length;
function association(rows, key) {
  const pairs = rows.filter((x) => x[key] && x.sleep);
  if (pairs.length < 5) return 'Log sleep and ' + key + ' together on at least five days.';
  const a = pairs.map((x) => +x.sleep),
    b = pairs.map((x) => +x[key]);
  const dot = (x, y) => x.reduce((sum, v, i) => sum + (v - mean(x)) * (y[i] - mean(y)), 0);
  const r = dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
  return Number.isFinite(r)
    ? 'Sleep and ' + key + ' · r = ' + r.toFixed(2) + ' over ' + pairs.length + ' days'
    : 'More variation needed for ' + key;
}
function Cycle({ date }) {
  const key = 'bloom.cycle.' + (Cloud.session()?.user.id || 'local');
  const [days, set] = React.useState(() => JSON.parse(localStorage.getItem(key) || '[]'));
  function save(list) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
      set(list);
    } catch {
      toast('Could not save locally.');
    }
  }
  return (
    <details>
      <summary>Private period log</summary>
      <p className="sm soft">
        Only in this browser. Anyone with access to this browser profile can read it. Excluded from sync and
        backups. Logging out clears it.
      </p>
      <label className="chk">
        <input
          type="checkbox"
          checked={days.includes(date)}
          onChange={(e) => save(e.target.checked ? [...days, date].sort() : days.filter((d) => d !== date))}
        />
        Period on {D.fmt(date)}
      </label>
      <p>
        {days
          .slice(-10)
          .map((d) => D.fmt(d))
          .join(' · ')}
      </p>
      {days.length > 0 && (
        <button
          className="link"
          onClick={() => {
            if (confirm('Erase the period log on this device?')) save([]);
          }}
        >
          Clear local log
        </button>
      )}
    </details>
  );
}
export function Wellness({ date }) {
  const h = S.health[date] || {},
    start = D.add(date, -29),
    rows = Object.entries(S.health)
      .filter(([d]) => d >= start && d <= date)
      .map(([, x]) => x);
  const sleep = rows.filter((x) => x.sleep !== undefined && x.sleep !== '').map((x) => +x.sleep);
  const work = (S.workouts || []).filter((x) => x.date >= start && x.date <= date);
  return (
    <section className="card stack studio mt">
      <h2>Daily care · {D.fmt(date)}</h2>
      <p>
        {[
          h.meals,
          h.protein !== undefined && h.protein !== '' && h.protein + ' g protein',
          h.mood && 'Mood ' + h.mood + '/5',
          h.screen !== undefined && h.screen !== '' && h.screen + ' min screen',
          h.social !== undefined && h.social !== '' && h.social + ' min social',
        ]
          .filter(Boolean)
          .join(' · ') || 'Meals, mood and screen time'}
      </p>
      <button
        className="btn ghost small"
        onClick={() =>
          openForm({
            title: 'Daily care',
            fields: [
              f('meals', 'Meals', 'area', h.meals),
              f('protein', 'Protein (g)', 'number', h.protein),
              f('mood', 'Mood', ['', '1', '2', '3', '4', '5'], h.mood),
              f('screen', 'Screen minutes', 'number', h.screen),
              f('social', 'Social media minutes', 'number', h.social),
            ],
            save: (o) => commit(() => Object.assign((S.health[date] ??= {}), o), 'Saved', true),
          })
        }
      >
        Log daily care
      </button>
      <h3>Last 30 days</h3>
      {!!sleep.length && (
        <p>
          {mean(sleep).toFixed(1)} h average sleep ·{' '}
          {Math.sqrt(mean(sleep.map((x) => (x - mean(sleep)) ** 2))).toFixed(1)} h standard deviation over{' '}
          {sleep.length} nights
        </p>
      )}
      <p className="soft sm">
        {association(rows, 'mood')} · {association(rows, 'energy')}. Positive values mean both tend to rise
        together.
      </p>
      <details>
        <summary>
          Workouts · {work.length} sessions · {work.reduce((n, x) => n + num(x.mins), 0)} min
        </summary>
        <Records
          name="workout"
          store="workouts"
          initial={{ date }}
          fields={[
            titleField('Exercise'),
            dateField(),
            f('mins', 'Minutes', 'number', 30, true),
            f('sets', 'Sets', 'number'),
            f('reps', 'Reps', 'number'),
            f('kg', 'Load in kg', 'number'),
          ]}
          describe={(x) =>
            D.fmt(x.date) +
            ' · ' +
            x.title +
            ' · ' +
            x.mins +
            ' min ' +
            (x.sets ? x.sets + ' × ' + x.reps : '') +
            (x.kg ? ' · ' + x.kg + ' kg' : '')
          }
        />
      </details>
      <details>
        <summary>Skincare routine</summary>
        <Records
          name="product"
          store="routine"
          fields={[
            titleField('Product'),
            f('when', 'Routine', ['AM', 'PM', 'Both']),
            f('notes', 'Order and notes', 'area'),
          ]}
          describe={(x) => (
            <label className="chk">
              <input
                type="checkbox"
                checked={!!x.log?.[date]}
                onChange={(e) =>
                  commit(() => {
                    (x.log ??= {})[date] = e.target.checked;
                  })
                }
              />
              {x.when} · {x.title} {x.notes}
            </label>
          )}
        />
      </details>
      <Cycle date={date} key={Cloud.session()?.user.id || 'local'} />
    </section>
  );
}
