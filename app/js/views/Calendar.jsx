import React from 'react';
import { icon } from '../illustrations.jsx';
import { D, Calc, S, DAYS } from '../store.js';
import { ib, check, headBar, btn, items, link, ring } from '../widgets.jsx';
import { habitRow, dueRow, taskRow, stepRow, dueShort } from './rows.jsx';
import { pageName } from './navigation.jsx';
const nav3 = (page, prev, label, next, now) => (
  <div className="row" style={{ gap: '4px', marginBottom: '18px' }}>
    <a className="ib" href={`#${page}/${prev}`} aria-label="Previous">
      {icon('left')}
    </a>
    <h2 style={{ minWidth: '0' }}>{label}</h2>
    <a className="ib" href={`#${page}/${next}`} aria-label="Next">
      {icon('right')}
    </a>
    {now ? (
      <a className="link" href={`#${page}`} style={{ marginLeft: '8px' }}>
        Go to now
      </a>
    ) : (
      ''
    )}
  </div>
);
function DayPage({ arg: date }) {
  const t = D.today(),
    d = D.valid(date) ? date : t,
    habits = Calc.dueOn(d),
    tasks = Calc.tasks('day', d),
    cls = Calc.classes(d);
  const timed = [
    ...cls.map((c) => ({
      t: c.start,
      h: (
        <div className="slot cls row between">
          <span>
            {c.title}
            <span className="s sm" style={{ display: 'block' }}>
              {c.start} to {c.end}
              {c.place ? ' · ' + c.place : ''}
            </span>
          </span>
          {ib('edit', 'Edit class ' + c.title, 'editClass', c.id)}
        </div>
      ),
    })),
    ...habits
      .filter((h) => h.time)
      .map((h) => ({
        t: h.time,
        h: (
          <div className="slot row">
            {check(Calc.got(h, d), h.name, d > t ? 'early' : 'habit', h.id, d)}
            <span className={`grow ${Calc.got(h, d) ? 'done-t' : ''}`}>
              {h.name}
              {h.mins ? (
                <span className="s soft sm" style={{ display: 'block' }}>
                  {h.mins} minutes
                </span>
              ) : (
                ''
              )}
            </span>
          </div>
        ),
      })),
    ...tasks
      .filter((k) => k.time)
      .map((k) => ({
        t: k.time,
        h: (
          <div className="slot row">
            {check(k.done, k.title, 'task', k.id)}
            <span className={`grow ${k.done ? 'done-t' : ''}`}>{k.title}</span>
            {ib('edit', 'Edit ' + k.title, 'editTask', k.id)}
          </div>
        ),
      })),
  ].sort((a, b) => a.t.localeCompare(b.t));
  const star = tasks.filter((k) => k.star),
    rest = tasks.filter((k) => !k.star),
    any = habits.filter((h) => !h.time),
    hr = (h) =>
      d > t ? (
        <div className="item">
          <span className="grow t">{h.name}</span>
        </div>
      ) : (
        habitRow(h, d)
      );
  return (
    <>
      {headBar(
        pageName('day', 'Day planner'),
        '',
        <>
          {btn(
            <>
              {icon('plus')}
              {'Add task'}
            </>,
            'newTask',
            '',
            'day',
            d,
          )}
          {btn('Add class', 'editClass', 'ghost', '', D.dow(d))}
        </>,
      )}
      {nav3('day', D.add(d, -1), d === t ? 'Today, ' + D.fmt(d) : D.long(d), D.add(d, 1), d !== t)}
      {Calc.dueIn(d, d).length ? (
        <section className="card back" style={{ marginBottom: '22px' }}>
          <h2>College today</h2>
          <div className="list">{items(Calc.dueIn(d, d).map(dueRow))}</div>
        </section>
      ) : (
        ''
      )}
      <div className="two">
        <section className="card">
          <h2>Schedule</h2>
          {timed.length ? (
            <div className="time">
              {items(
                timed.map((x) => (
                  <>
                    <span className="num">{x.t}</span>
                    {x.h}
                  </>
                )),
              )}
            </div>
          ) : (
            <p className="soft">Nothing with a set time. Give a task or habit a time and it appears here.</p>
          )}
        </section>
        <div className="stack gap-l">
          <section className="card">
            <h2>Top priorities</h2>
            {star.length ? (
              <div className="list">{items(star.map((k) => taskRow(k)))}</div>
            ) : (
              <p className="soft">Tap the star on up to three tasks that matter most.</p>
            )}
          </section>
          <section className="card">
            <h2>Tasks</h2>
            {rest.length ? (
              <div className="list">{items(rest.map((k) => taskRow(k)))}</div>
            ) : (
              <p className="soft">{tasks.length ? 'Everything left is a priority.' : 'No tasks yet.'}</p>
            )}
          </section>
          <section className="card">
            <h2>Routine</h2>
            {any.length ? (
              <div className="list">{items(any.map(hr))}</div>
            ) : (
              <p className="soft">No habits planned for this day.</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
function WeekPage({ arg: wk }) {
  const t = D.today(),
    mon = D.valid(wk) ? D.monday(wk) : D.monday(t),
    end = D.add(mon, 6),
    goals = Calc.tasks('week', mon),
    steps = Calc.steps(mon, end);
  return (
    <>
      {headBar(
        pageName('week', 'Week planner'),
        'Pick a few things that would make this week feel good.',
        btn(
          <>
            {icon('plus')}
            {'Add weekly step'}
          </>,
          'newTask',
          '',
          'week',
          mon,
        ),
      )}
      {nav3('week', D.add(mon, -7), `${D.fmt(mon)} to ${D.fmt(end)}`, D.add(mon, 7), mon !== D.monday(t))}
      <div className="two">
        <div className="wk">
          {items(
            [...Array(7)].map((_, i) => {
              const d = D.add(mon, i),
                h = Calc.dueOn(d).filter((x) => x.kind === 'block'),
                k = Calc.tasks('day', d),
                c = Calc.classes(d);
              return (
                <section className="card">
                  <div className="row between" style={{ marginBottom: '4px' }}>
                    <h3>
                      <a href={`#day/${d}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                        {D.fmt(d, { weekday: 'long' })} <span className="soft">{D.fmt(d)}</span>
                      </a>
                      {d === t ? (
                        <>
                          {' '}
                          <span className="tag">Today</span>
                        </>
                      ) : (
                        ''
                      )}
                    </h3>
                    {ib('plus', 'Add task on ' + D.long(d), 'newTask', 'day', d)}
                  </div>
                  {c.length ? (
                    <p className="soft sm">
                      {c.length} {c.length === 1 ? 'class' : 'classes'}, last one ends{' '}
                      {c
                        .map((x) => x.end)
                        .sort()
                        .pop()}
                    </p>
                  ) : (
                    ''
                  )}
                  <div className="list">
                    {items(Calc.dueIn(d, d).map(dueRow))}
                    {items(
                      h.map((x) =>
                        d > t ? (
                          <div className="item">
                            <span className="grow t">
                              {x.name}
                              <span className="s">
                                {[x.time, x.mins && x.mins + ' min'].filter(Boolean).join(', ')}
                              </span>
                            </span>
                          </div>
                        ) : (
                          habitRow(x, d, true)
                        ),
                      ),
                    )}
                    {items(k.map((x) => taskRow(x)))}
                  </div>
                </section>
              );
            }),
          )}
        </div>
        <div className="stack gap-l">
          <section className="card">
            <h2>This week's steps</h2>
            {goals.length ? (
              <div className="list">{items(goals.map((k) => taskRow(k)))}</div>
            ) : (
              <p className="soft">Nothing yet. Three is plenty.</p>
            )}
          </section>
          <section className="card">
            <h2>Goal dates</h2>
            {steps.length ? (
              <div className="list">{items(steps.map(stepRow))}</div>
            ) : (
              <p className="soft">No goal dates this week.</p>
            )}
          </section>
          <section className="card">
            <h3>Weekly review</h3>
            <p className="soft" style={{ marginBottom: '12px' }}>
              Twenty quiet minutes: what worked, what was hard, what comes next.
            </p>
            {btn('Write my review', 'newEntry', 'ghost', 'weekly')}
          </section>
        </div>
      </div>
    </>
  );
}
function MonthPage({ arg: mm }) {
  const t = D.today(),
    m = /^\d{4}-(0[1-9]|1[0-2])$/.test(mm || '') ? mm : D.month(t),
    first = m + '-01',
    n = D.daysIn(m),
    info = S.months[m] || {},
    tasks = Calc.tasks('month', m),
    steps = Calc.steps(first, `${m}-${n}`);
  const done = tasks.filter((k) => k.done).length + steps.filter(Calc.reached).length,
    all = tasks.length + steps.length;
  const blanks = (n) => items(Array.from({ length: n }, () => <span className="bx"></span>));
  const days = [];
  for (let i = 1; i <= n; i++) {
    const d = `${m}-${String(i).padStart(2, '0')}`,
      l = [
        ...Calc.dueIn(d, d).map((x) => ({
          n: dueShort(x),
          c: Calc.info(x) ? 'h' : x.done ? 't done-t' : x.kind === 'exam' || x.kind === 'quiz' ? 'x' : 'c',
        })),
        ...steps.filter((x) => x.date === d).map((x) => ({ n: x.a.title, c: '' })),
        ...Calc.tasks('day', d).map((x) => ({ n: x.title, c: 't' })),
      ];
    days.push(
      <a
        key={d}
        href={`#day/${d}`}
        className={d === t ? 'today' : ''}
        aria-label={`${D.long(d)}${l.length ? `, ${l.length} ${l.length === 1 ? 'item' : 'items'}` : ''}`}
      >
        <b>{i}</b>
        {items(
          l.slice(0, l.length > 3 ? 2 : 3).map((x) => (
            <em className={x.c} title={x.n}>
              {x.n}
            </em>
          )),
        )}
        {l.length > 3 ? <em className="t">{l.length - 2} more</em> : ''}
      </a>,
    );
  }
  const cells = (
    <>
      {DAYS.map((d) => (
        <span key={d} className="ch">
          {d}
        </span>
      ))}
      {blanks(D.dow(first))}
      {days}
      {blanks((7 - ((D.dow(first) + n) % 7)) % 7)}
    </>
  );
  return (
    <>
      {headBar(
        pageName('month', 'Month planner'),
        '',
        btn(
          <>
            {icon('plus')}
            {'Add monthly goal'}
          </>,
          'newTask',
          '',
          'month',
          m,
        ),
      )}
      {nav3('month', D.addMonth(m, -1), D.monthName(m), D.addMonth(m, 1), m !== D.month(t))}
      <section className="row between wrap" style={{ marginBottom: '20px' }}>
        <div className="grow">
          {info.theme ? <p className="quote">{info.theme}</p> : ''}
          <p className="soft">
            {info.focus || 'Give this month a word and a focus.'} {link('Edit', 'editMonth', m)}
          </p>
        </div>
        {all ? ring(done / all, 'm' + m, 72, `${done} of ${all} monthly items done`, `${done}/${all}`) : ''}
      </section>
      <div className="cal">{cells}</div>
      <div className="half mt">
        <section className="card">
          <h2>Monthly goals</h2>
          {tasks.length ? (
            <div className="list">{items(tasks.map((k) => taskRow(k)))}</div>
          ) : (
            <p className="soft">No monthly goals yet.</p>
          )}
        </section>
        <section className="card">
          <h2>Milestones</h2>
          {steps.length ? (
            <div className="list">{items(steps.map(stepRow))}</div>
          ) : (
            <p className="soft">No goal dates this month.</p>
          )}
        </section>
      </div>
    </>
  );
}

export { DayPage, WeekPage, MonthPage, nav3 };
