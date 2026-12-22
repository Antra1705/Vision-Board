import React from 'react';
import { Calc, num, D } from '../store.js';
import { linkName } from './navigation.jsx';
import { check, at, ib } from '../widgets.jsx';
import { icon, blossom } from '../illustrations.jsx';
import { nf } from '../ui.jsx';
function habitRow(h, d, timed) {
  const g = Calc.got(h, d),
    to = h.links.map(linkName).filter(Boolean).join(', ');
  return (
    <div className="item">
      {check(g, h.name, 'habit', h.id, d)}
      <div className="grow t">
        <span className={g ? 'done-t' : ''}>{h.name}</span>
        <span className="s">
          {g === 2
            ? 'Small version done, and it counts'
            : [timed && h.time ? h.time + (h.mins ? `, ${h.mins} min` : '') : '', to ? 'for ' + to : '']
                .filter(Boolean)
                .join(' · ')}
        </span>
      </div>
      {!g && h.tiny ? (
        <button type="button" className="btn ghost small" title={h.tiny} {...at('tiny', h.id, d)}>
          Small version
        </button>
      ) : (
        ''
      )}
    </div>
  );
}
function taskRow(t, ctx = '') {
  const to = t.link ? linkName(t.link) : linkName({ goalId: t.goalId });
  const s = [t.time, to && 'for ' + to, ctx].filter(Boolean).join(' · ');
  return (
    <div className="item">
      {check(t.done, t.title, 'task', t.id)}
      <div className="grow t">
        <span className={t.done ? 'done-t' : ''}>{t.title}</span>
        {s ? <span className="s">{s}</span> : ''}
      </div>
      <button
        type="button"
        className={`ib ${t.star ? 'on' : ''}`}
        aria-pressed={!!t.star}
        aria-label={`Priority: ${t.title}`}
        title="Priority"
        {...at('star', t.id)}
      >
        {icon('star')}
      </button>
      {ib('edit', 'Edit ' + t.title, 'editTask', t.id)}
    </div>
  );
}
function stepRow(x) {
  const isC = x.a.type === 'count',
    v = isC ? Calc.value(x.a) : 0,
    ok = Calc.reached(x);
  return (
    <div className="item">
      {x.a.type !== 'step' ? (
        <span className="ck" aria-hidden="true">
          {blossomSmall(ok)}
        </span>
      ) : (
        check(x.a.done, x.a.title, 'step', x.g.id, x.a.id)
      )}
      <div className="grow t">
        <a
          href={`#goal/${x.g.id}`}
          style={{ color: 'inherit', textDecoration: 'none' }}
          className={ok ? 'done-t' : ''}
        >
          {x.a.title}
          {isC ? `: ${nf(v)} of ${nf(x.mark ?? num(x.a.target))}` : ''}
        </a>
        <span className="s">
          {D.fmt(x.date)} · {x.g.short || x.g.title}
        </span>
      </div>
    </div>
  );
}
const KINDS = {
  assignment: 'Assignment',
  project: 'Project',
  quiz: 'Quiz',
  exam: 'Exam',
  holiday: 'Holiday',
  event: 'Event',
  other: 'Other',
};
const dueShort = (x) => `${x.course ? x.course + ' ' : ''}${x.title}`;
const inDays = (x) => {
  const t = D.today(),
    n = D.diff(t, x.date);
  return Calc.passed(x)
    ? ''
    : Calc.last(x) < t
      ? 'Past due'
      : n < 0
        ? 'On now'
        : n === 0
          ? 'Today'
          : n === 1
            ? 'Tomorrow'
            : `${n} days`;
};
function dueRow(x) {
  const w = inDays(x),
    when =
      D.fmt(x.date, { weekday: 'short', day: 'numeric', month: 'short' }) +
      (Calc.last(x) > x.date ? ' to ' + D.fmt(x.end) : '');
  const s = [
    when,
    x.time,
    x.place,
    x.marks && `${nf(num(x.marks))} marks`,
    x.score !== '' && x.score != null && `scored ${nf(num(x.score))}`,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <div className="item">
      {Calc.info(x) ? (
        <span className="ck" aria-hidden="true">
          {blossomSmall(true)}
        </span>
      ) : (
        check(x.done, `${x.name || ''} ${x.title}`, 'due', x.id)
      )}
      <div className="grow t">
        <span className={x.done ? 'done-t' : ''}>
          {x.title}
          {x.name || x.course ? `, ${x.name || x.course}` : ''}
        </span>
        <span className="s">{s}</span>
        {x.tentative ? <span className="tag">Expected, not confirmed</span> : ''}
      </div>
      {w ? <span className={/Today|Tomorrow|Past|now/.test(w) ? 'tag' : 'soft sm num'}>{w}</span> : ''}
      {ib('edit', 'Edit ' + dueShort(x), 'editDue', x.id)}
    </div>
  );
}
const blossomSmall = (ok) => (
  <svg width="26" height="26" viewBox="-26 -26 52 52">
    {blossom(ok ? 1 : 0)}
  </svg>
);

export { KINDS, habitRow, dueRow, taskRow, stepRow, dueShort, blossomSmall };
