import React from 'react';
import { S, D, Calc, uid, commit } from '../store.js';
import { courses, rollover, gpa } from '../planning.js';
import { headBar, btn } from '../widgets.jsx';
import { blossom } from '../illustrations.jsx';
import { Records, titleField, dateField, field } from './Records.jsx';
import { isOff } from './navigation.jsx';
const sessions = () => S.sessions || [];
const sum = (rows) => rows.reduce((n, x) => n + Number(x.mins), 0);
const hours = (n) => (n / 60).toFixed(1) + ' h';
export function finishTimer() {
  const x = S?.timer;
  if (x?.end && x.end <= Date.now()) {
    commit(
      () => {
        const list = (S.sessions ??= []);
        if (!list.some((r) => r.id === x.id))
          list.push({ id: x.id, title: x.title, date: x.date, mins: x.mins });
        S.timer = null;
      },
      'Focus complete · ' + x.mins + ' min saved',
    );
  }
}
function Timer() {
  const x = S.timer,
    [now, tick] = React.useState(Date.now()),
    [title, set] = React.useState(''),
    [mins, length] = React.useState(25),
    [quiet, hide] = React.useState(false);
  React.useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  const left = x ? Math.max(0, x.end ? x.end - now : x.left) : mins * 60000,
    sec = Math.ceil(left / 1000);
  return (
    <section className={'card stack sakura-clock' + (quiet ? ' quiet' : '')}>
      <svg width="90" viewBox="-40 -40 80 80" aria-hidden="true">
        {blossom(x ? 1 - left / (x.mins * 60000) : 1, false)}
      </svg>
      {x ? (
        <h2>{x.title}</h2>
      ) : (
        <>
          <label className="f">
            Subject or project
            <input
              list="subjects"
              value={title}
              placeholder="Deep work"
              onChange={(e) => set(e.target.value)}
            />
            <datalist id="subjects">
              {[...courses().map((c) => c.name), 'DSA', 'GSoC'].map((c) => (
                <option value={c} key={c} />
              ))}
            </datalist>
          </label>
          <label className="f">
            Minutes
            <input type="number" min="1" max="240" value={mins} onChange={(e) => length(e.target.value)} />
          </label>
        </>
      )}
      <strong className="clock-time">
        {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}
      </strong>
      <div className="acts">
        {!x ? (
          <button
            className="btn"
            disabled={!Number.isInteger(+mins) || mins < 1 || mins > 240}
            onClick={() =>
              commit(() => {
                S.timer = {
                  id: uid(),
                  title: title.trim() || 'Deep work',
                  date: D.today(),
                  mins: +mins,
                  end: Date.now() + mins * 60000,
                };
              })
            }
          >
            Start focus
          </button>
        ) : (
          <>
            <button
              className="btn"
              onClick={() =>
                commit(() => {
                  S.timer = x.end
                    ? { ...x, left: Math.max(0, x.end - Date.now()), end: null }
                    : { ...x, end: Date.now() + x.left };
                })
              }
            >
              {x.end ? 'Pause' : 'Resume'}
            </button>
            <button
              className="link"
              onClick={() =>
                commit(
                  () => {
                    S.timer = null;
                  },
                  'Session cancelled',
                  true,
                )
              }
            >
              Cancel
            </button>
          </>
        )}
        <button className="link" onClick={() => hide(!quiet)}>
          {quiet ? 'Exit quiet view' : 'Quiet view'}
        </button>
      </div>
    </section>
  );
}
export function stats(from, to) {
  const sessionsIn = sessions().filter((x) => x.date >= from && x.date <= to);
  let done = 0,
    total = 0;
  for (let d = from; d <= to; d = D.add(d, 1)) {
    const day = Calc.day(d);
    done += day.done;
    total += day.total;
  }
  return done + '/' + total + ' tasks & habits · ' + hours(sum(sessionsIn)) + ' focused';
}
export function Report() {
  const t = D.today(),
    sun = D.add(D.monday(t), D.dow(t) === 6 ? 6 : -1);
  const [offset, set] = React.useState(0),
    end = D.add(sun, offset),
    start = D.monday(end);
  const logs = sessions().filter((x) => x.date >= start && x.date <= end);
  return (
    <section className="card stack">
      <h2>Sunday report</h2>
      <div className="row between">
        <button className="link" onClick={() => set(offset - 7)}>
          Earlier
        </button>
        <strong>
          {D.fmt(start)} – {D.fmt(end)}
        </strong>
        <button className="link" disabled={!offset} onClick={() => set(offset + 7)}>
          Later
        </button>
      </div>
      <p>{stats(start, end)}</p>
      <p className="soft sm">Previous week · {stats(D.add(start, -7), D.add(end, -7))}</p>
      {[...new Set(logs.map((x) => x.title))].map((k) => (
        <p key={k}>
          {k} · {hours(sum(logs.filter((x) => x.title === k)))}
        </p>
      ))}
      <h3>Last 12 weeks</h3>
      <div className="study-heat">
        {Array.from({ length: 84 }, (_, i) => {
          const d = D.add(end, i - 83),
            day = Calc.day(d),
            level = day.total ? day.done / day.total : 0;
          return (
            <a
              href={'#day/' + d}
              key={d}
              title={D.fmt(d) + ' · ' + day.done + '/' + day.total}
              aria-label={D.fmt(d) + ' · ' + day.done + '/' + day.total}
              style={{ opacity: 0.12 + level * 0.88 }}
            />
          );
        })}
      </div>
      <p className="sm soft">
        Each column starts Monday. Darker days have more planned tasks and habits completed.
      </p>
    </section>
  );
}
export function FocusPage() {
  const t = D.today(),
    week = sessions().filter((x) => x.date >= D.monday(t) && x.date <= t);
  return (
    <>
      {headBar('Focus', 'One session at a time.', btn('New task', 'newTask', '', 'day', t))}
      <div className="studio stack gap-l">
        <div className="half">
          <Timer />
          <section className="card stack">
            <h2>Top three</h2>
            <p className="soft sm">Star tasks to move them to the top.</p>
            {Calc.tasks('day', t)
              .filter((x) => !x.done)
              .slice(0, 3)
              .map((x) => (
                <div className="row between" key={x.id}>
                  {x.title}
                  {btn('Edit', 'editTask', 'ghost small', x.id)}
                </div>
              ))}
            <label className="chk">
              <input
                type="checkbox"
                checked={!!S.settings.rollover}
                onChange={(e) => {
                  const checked = e.target.checked;
                  commit(() => {
                    S.settings.rollover = checked;
                  });
                  rollover();
                }}
              />
              Move all unfinished past daily tasks to today and clear their times on opening or at midnight
            </label>
            <h3>Study this week · {hours(sum(week))}</h3>
            {[...new Set(week.map((x) => x.title))].map((k) => (
              <p key={k}>
                {k} · {hours(sum(week.filter((x) => x.title === k)))}
              </p>
            ))}
          </section>
        </div>
        <Report />
        <details className="card">
          <summary>Focus log</summary>
          <Records
            name="session"
            store="sessions"
            fields={[
              titleField('Subject or project'),
              dateField(),
              field('mins', 'Minutes', 'number', 25, true),
            ]}
            describe={(x) => D.fmt(x.date) + ' · ' + x.title + ' · ' + x.mins + ' min'}
          />
        </details>
      </div>
    </>
  );
}
export function Overview() {
  if (isOff('home', 'overview')) return null;
  const t = D.today(),
    h = S.health[t] || {},
    tasks = Calc.tasks('day', t).filter((x) => !x.done),
    classes = Calc.classes(t)
      .slice()
      .sort((a, b) => a.start.localeCompare(b.start));
  const dsa = S.goals.find((g) => g.id === 'dsa')?.actions.find((x) => x.type === 'count');
  const gs = S.goals
    .find((g) => g.id === 'gsoc')
    ?.actions.find((a) => a.type === 'count' && /pull request/i.test(a.title));
  const tiles = [
    [
      'day',
      'Timetable',
      classes
        .slice(0, 3)
        .map((x) => x.start + ' ' + x.title)
        .join(' · ') || 'No classes today',
    ],
    [
      'focus',
      'Top three',
      tasks
        .slice(0, 3)
        .map((x) => x.title)
        .join(' · ') || 'Pick a priority',
    ],
    [
      'focus',
      'Focus',
      S.timer
        ? S.timer.title + ' · ' + (S.timer.end ? 'In progress' : 'Paused')
        : hours(sum(sessions().filter((x) => x.date === t))) + ' today',
    ],
    ['study', 'Academics', gpa()],
    [
      'career',
      'DSA',
      (dsa ? Calc.value(dsa) + ' / ' + dsa.target : (S.problems || []).length + ' logged') +
        ' · ' +
        (S.problems || []).filter((x) => x.next && x.next <= t).length +
        ' to revisit',
    ],
    [
      'career',
      'GSoC',
      gs
        ? Calc.value(gs) + ' / ' + gs.target + ' merged' + (gs.due ? ' · ' + D.fmt(gs.due) : '')
        : (S.projects || []).length + ' entries',
    ],
    [
      'health',
      'Health',
      [h.sleep && h.sleep + ' h sleep', h.energy && h.energy + '/5 energy'].filter(Boolean).join(' · ') ||
        'Check in',
    ],
    ['insights', 'This week', stats(D.monday(t), t)],
  ];
  return (
    <div className="overview">
      {tiles.map(
        ([page, title, value]) =>
          !isOff('pages', page) && (
            <a className="card" key={title} href={'#' + page}>
              <strong>{title} ↗</strong>
              <span className="soft sm">{value}</span>
            </a>
          ),
      )}
    </div>
  );
}
