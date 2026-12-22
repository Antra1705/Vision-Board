import { Semester } from './Semester.jsx';
import React from 'react';
import { Calc, S, D, find, num, clamp, DAYS } from '../store.js';
import { blossomIco, pageName, tracker } from './navigation.jsx';
import { icon } from '../illustrations.jsx';
import { bar, headBar, btn, items, empty, check, ib, ring, link } from '../widgets.jsx';
import { pct, cur, rs, nf } from '../ui.jsx';
import { taskRow } from './rows.jsx';
const goalStatus = (g) =>
  g.result === 'yes'
    ? 'Achieved'
    : g.result === 'no'
      ? 'Closed'
      : Calc.locked(g)
        ? 'Locked'
        : g.status === 'paused'
          ? 'Paused'
          : '';
function GoalsPage() {
  const areas = [...new Set([...S.settings.areas, ...S.goals.map((g) => g.area || 'Other')])].filter((a) =>
    S.goals.some((g) => (g.area || 'Other') === a),
  );
  const card = (g) => {
    const q = Calc.goal(g),
      st = goalStatus(g),
      off = Calc.locked(g) || g.status === 'paused',
      t = D.today();
    return (
      <a className={`card goal ${off ? 'dim' : ''}`} href={`#goal/${g.id}`}>
        <div className="row">
          {blossomIco(q, off)}
          <div className="grow">
            <h3>{g.title}</h3>
            {st ? (
              <span className="tag">
                {Calc.locked(g) ? icon('lock') : ''}
                {st}
              </span>
            ) : g.deadline ? (
              <span className="soft sm">
                {D.fmt(g.deadline, { day: 'numeric', month: 'long' })}
                {g.deadline >= t ? `, ${D.diff(t, g.deadline)} days` : ''}
              </span>
            ) : (
              <span className="soft sm">No deadline</span>
            )}
          </div>
        </div>
        {bar(q, 'g' + g.id, g.title + ' progress')}
        <div className="row between sm">
          <span className="num">{pct(q)}%</span>
          <span className="soft">
            {g.actions.filter((a) => Calc.action(a) >= 1).length} of {g.actions.length}{' '}
            {g.actions.length === 1 ? 'action' : 'actions'} complete
          </span>
        </div>
      </a>
    );
  };
  return (
    <>
      {headBar(
        pageName('goals'),
        'Progress comes from the actions you control. Results are celebrated separately, so a rejection never erases your effort.',
        btn(
          <>
            {icon('plus')}
            {'New goal'}
          </>,
          'newGoal',
        ),
      )}
      {items(
        areas.map((a) => (
          <section style={{ marginBottom: '34px' }}>
            <h2 style={{ marginBottom: '14px' }}>{a}</h2>
            <div className="auto">{items(S.goals.filter((g) => (g.area || 'Other') === a).map(card))}</div>
          </section>
        )),
      ) ||
        empty(
          'No goals yet. If you have a plan file, open it to bring your goals in.',
          <>
            {btn('Open my plan file', 'restore')} {btn('Add a goal', 'newGoal', 'ghost')}
          </>,
        )}
    </>
  );
}
function GoalPage({ arg: id }) {
  const g = find(S.goals, id);
  if (!g)
    return (
      <>
        {headBar('Goal not found')}
        <a className="btn" href="#goals">
          Back to goals
        </a>
      </>
    );
  const q = Calc.goal(g),
    lock = Calc.locked(g),
    hs = S.habits.filter((h) => h.links.some((l) => l.goalId === id)),
    ts = S.tasks
      .filter((t) => (t.link ? t.link.goalId : t.goalId) === id && !t.done)
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .slice(0, 8);
  const src = {
    college: 'Counts assignments and projects you tick off in College.',
    earned: 'Adds up from the earnings you log in Money.',
    skin: 'Counts the months with a skin photo in Health.',
    food: `Counts finished weeks with ${S.settings.outLimit} or fewer: ${tracker('out').l.toLowerCase()}. Log at least 5 days in Health.`,
  };
  const act = (a) => {
    const v = Calc.value(a),
      p = Calc.action(a),
      pc = Calc.pace(a);
    if (a.type !== 'count')
      return (
        <div className="item">
          {check(a.done, a.title, 'step', g.id, a.id)}
          <div className="grow t">
            <span className={a.done ? 'done-t' : ''}>{a.title}</span>
            {a.done ? (
              <span className="s">Done {D.fmt(a.done)}</span>
            ) : a.due ? (
              <span className="s">by {D.fmt(a.due, { day: 'numeric', month: 'long' })}</span>
            ) : (
              ''
            )}
          </div>
          {ib('edit', 'Edit ' + a.title, 'editAction', g.id, a.id)}
        </div>
      );
    const span = num(a.target) - num(a.start),
      money = a.source === 'earned' || a.unit === '₹' || a.unit === cur(),
      f = (n) => (money ? rs(n) : nf(n));
    return (
      <div className="act">
        <div className="row between">
          <div className="grow">
            <strong style={{ fontWeight: '500' }}>{a.title}</strong>
          </div>
          {a.source
            ? ''
            : btn(
                <>
                  {icon('plus')}
                  {'Log'}
                </>,
                'logCount',
                'ghost small',
                g.id,
                a.id,
              )}
          {ib('edit', 'Edit ' + a.title, 'editAction', g.id, a.id)}
        </div>
        {bar(
          p,
          'a' + a.id,
          a.title,
          span > 0 ? a.marks.map((m) => clamp((num(m.n) - num(a.start)) / span) * 100) : [],
        )}
        <div className="row between wrap sm">
          <span className="num">
            {f(v)} of {f(num(a.target))} {money ? '' : a.unit || ''}
          </span>
          <span className="soft">
            {pc
              ? `Next: ${f(pc.n)} by ${D.fmt(pc.date)}, about ${money ? rs(pc.week) : nf(Math.max(0.1, Math.round(pc.week * 10) / 10))} a week`
              : v >= num(a.target)
                ? 'Reached'
                : ''}
          </span>
        </div>
        {a.source ? <p className="soft sm">{src[a.source]}</p> : ''}
        {a.entries.length ? (
          <details>
            <summary>Entries you logged ({a.entries.length})</summary>
            <div className="list">
              {items(
                [...a.entries]
                  .reverse()
                  .slice(0, 60)
                  .map((e) => (
                    <div className="item">
                      <span className="grow">
                        {e.n > 0 ? '+' : ''}
                        {f(num(e.n))}
                        <span className="s">
                          {D.fmt(e.date)}
                          {e.note ? ' · ' + e.note : ''}
                        </span>
                      </span>
                      {ib('x', 'Remove this entry', 'delEntry', g.id, a.id, e.id)}
                    </div>
                  )),
              )}
            </div>
          </details>
        ) : (
          ''
        )}
      </div>
    );
  };
  return (
    <>
      <a
        href="#goals"
        className="row soft"
        style={{ textDecoration: 'none', marginBottom: '16px', width: 'max-content' }}
      >
        {icon('left')}All goals
      </a>
      {headBar(
        g.title,
        g.why ? g.why : '',
        <>
          {btn('Edit goal', 'editGoal', 'ghost', id)}
          {g.status === 'paused'
            ? btn('Resume', 'pauseGoal', 'ghost', id)
            : g.result
              ? ''
              : btn('Pause', 'pauseGoal', 'ghost', id)}
        </>,
      )}
      {lock ? (
        <div className="card back" style={{ marginBottom: '22px' }}>
          <div className="row">
            {icon('lock')}
            <p>
              This unlocks when you achieve{' '}
              {items(
                g.unlockBy
                  .map((i) => find(S.goals, i))
                  .filter(Boolean)
                  .map((x) => <a href={`#goal/${x.id}`}>{x.title}</a>),
                ' or ',
              )}
              .
            </p>
          </div>
        </div>
      ) : (
        ''
      )}
      {S.settings.semester?.goalId === id && <Semester />}
      <div className="two">
        <section className="card">
          <div className="row between">
            <h2>Your actions</h2>
            {ring(q, 'g' + id, 72, pct(q) + '% complete')}
          </div>
          {items(g.actions.map(act)) || empty('Add the steps you control. They fill the progress bar.')}
          <div className="row wrap" style={{ marginTop: '16px' }}>
            {btn(
              <>
                {icon('plus')}
                {'Add step'}
              </>,
              'addAction',
              'ghost',
              id,
              'step',
            )}
            {btn(
              <>
                {icon('plus')}
                {'Add counter'}
              </>,
              'addAction',
              'ghost',
              id,
              'count',
            )}
          </div>
        </section>
        <div className="stack gap-l">
          <section className="card">
            <h3>The result</h3>
            <p style={{ marginBottom: '14px' }}>{g.result_text || 'Add the result you are hoping for.'}</p>
            {g.result === 'yes' ? (
              <>
                <p className="tag">
                  Achieved {D.fmt(g.resultDate, { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
                <p>{link('Undo', 'result', id, '')}</p>
              </>
            ) : g.result === 'no' ? (
              <>
                <p className="soft">
                  It didn't happen this time. Your {pct(q)}% is still yours, and it comes with you to the next
                  one.
                </p>
                <p>{link('Reopen this goal', 'result', id, '')}</p>
              </>
            ) : (
              <div className="row wrap">
                {btn('It happened!', 'result', '', id, 'yes')}
                {btn("Didn't happen this time", 'result', 'ghost', id, 'no')}
              </div>
            )}
            {g.deadline ? (
              <p className="soft sm" style={{ marginTop: '14px' }}>
                Deadline: {D.fmt(g.deadline, { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            ) : (
              ''
            )}
          </section>
          <section className="card">
            <h3>Habits feeding this</h3>
            <div className="list">
              {items(
                hs.map((h) => (
                  <div className="item">
                    <div className="grow t">
                      {h.name}
                      <span className="s">
                        {h.days.length === 7 ? 'Every day' : h.days.map((d) => DAYS[d]).join(', ')}
                        {h.start > D.today() ? `, from ${D.fmt(h.start)}` : ''}
                        {h.end ? `, until ${D.fmt(h.end)}` : ''}
                      </span>
                    </div>
                    {ib('edit', 'Edit ' + h.name, 'editHabit', h.id)}
                  </div>
                )),
              ) || <p className="soft">No habits are linked yet.</p>}
            </div>
            {btn(
              <>
                {icon('plus')}
                {'Link a new habit'}
              </>,
              'newHabit',
              'ghost small',
              id,
            )}
          </section>
          {ts.length ? (
            <section className="card">
              <h3>Planned tasks</h3>
              <div className="list">
                {items(
                  ts.map((t) =>
                    taskRow(
                      t,
                      t.scope === 'month'
                        ? D.monthName(t.date)
                        : t.scope === 'week'
                          ? 'week of ' + D.fmt(t.date)
                          : D.fmt(t.date),
                    ),
                  ),
                )}
              </div>
            </section>
          ) : (
            ''
          )}
        </div>
      </div>
    </>
  );
}

export { GoalsPage, GoalPage };
