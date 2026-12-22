import { Overview } from './Focus.jsx';
import React from 'react';
import { D, S, Calc, clamp } from '../store.js';
import { items, empty, btn, waterCard, ring, link, bar, moveCard } from '../widgets.jsx';
import { Agenda, DateActions } from './Agenda.jsx';
import { taskRow, habitRow, stepRow } from './rows.jsx';
import { bloomPercent } from '../ui.jsx';
import { branchArt, icon, heroArt } from '../illustrations.jsx';
import { arranged, isOff } from './navigation.jsx';
import { Cloud } from '../cloud.js';
function HomePage() {
  const [affNext, setAffNext] = React.useState(0);
  const t = D.today(),
    p = S.profile,
    hr = new Date().getHours(),
    hello = hr < 4 ? 'Still up' : hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const before = t < p.start,
    after = t > p.end,
    dd = Calc.day(t),
    over = Calc.overall(),
    back = Calc.returning();
  const habits = Calc.dueOn(t),
    tasks = Calc.tasks('day', t),
    late = S.tasks.filter((k) => k.scope === 'day' && !k.done && k.date < t);
  const next = Calc.steps(D.add(t, 0), D.add(t, before ? 60 : 30))
    .filter((x) => !Calc.reached(x))
    .slice(0, 4);
  const aff = S.affirmations.length
    ? S.affirmations[(Math.abs(D.diff('2027-01-01', t)) + affNext) % S.affirmations.length].text
    : '';
  const total = D.diff(p.start, p.end) + 1,
    gone = clamp(D.diff(p.start, t), 0, total),
    wait = S.settings.lastBackup ? D.diff(S.settings.lastBackup, t) : null;
  const narrow = innerWidth < 820,
    show = S.rest.includes(t) ? [] : back.slice(0, 4);
  const card = {
    branch: () => (
      <section className="branch-wrap" aria-labelledby="br">
        <div className="branch-top">
          <h2 id="br">Your branch</h2>
          <p className="soft">
            <span className="big num bloom-percent" style={{ color: 'var(--ink)' }}>
              {bloomPercent(over)}
            </span>{' '}
            in bloom
          </p>
        </div>
        {S.goals.length
          ? branchArt(S.goals, narrow)
          : empty(
              'Each goal you add becomes a bud here and opens as you make progress.',
              <>
                {btn('Add a goal', 'newGoal')} {btn('Open a plan file', 'restore', 'ghost')}
              </>,
            )}
      </section>
    ),
    water: () => waterCard(t),
    today: () => (
      <section className="card">
        <div className="row between">
          <h2>Today</h2>
          {dd.total
            ? ring(
                dd.total ? dd.done / dd.total : 0,
                'today',
                58,
                `${dd.done} of ${dd.total} done today`,
                `${dd.done}/${dd.total}`,
              )
            : ''}
        </div>
        {S.rest.includes(t) ? (
          <p className="soft">
            Today is a rest day. Nothing is counted against you. {link('Undo rest day', 'rest', t)}
          </p>
        ) : (
          ''
        )}
        <div className="list">
          {items(tasks.map((k) => taskRow(k)))}
          {items(habits.filter((h) => !show.includes(h)).map((h) => habitRow(h, t, true)))}
        </div>
        {!tasks.length && !habits.length
          ? empty(
              before && S.habits.length
                ? `Your habits begin on ${D.fmt(p.start, { day: 'numeric', month: 'long' })}. Until then, add anything you want to get ready.`
                : 'Nothing planned yet.',
              S.habits.length ? '' : btn('Add your first habit', 'newHabit'),
            )
          : ''}
        {before && next.length ? (
          <>
            <h3 className="mt">First things coming up</h3>
            <div className="list">{items(next.map(stepRow))}</div>
          </>
        ) : (
          ''
        )}
        {late.length ? (
          <>
            <h3 className="mt">Still open from before</h3>
            <div className="list">
              {items(
                late.slice(0, 5).map((k) => (
                  <div className="item">
                    <div className="grow t">
                      {k.title}
                      <span className="s">{D.fmt(k.date)}</span>
                    </div>
                    {btn('Move to today', 'moveToday', 'ghost small', k.id)}
                  </div>
                )),
              )}
            </div>
          </>
        ) : (
          ''
        )}
        <div className="row wrap" style={{ marginTop: '14px' }}>
          {btn(
            <>
              {icon('plus')}
              {'Add a task'}
            </>,
            'newTask',
            'ghost',
            'day',
            t,
          )}
          <a className="link" href="#day">
            Open day planner
          </a>
        </div>
      </section>
    ),
    college: () => <Agenda />,
    countdown: () => (
      <section className="card">
        <div className="countdown">
          <span className="big num">{before ? D.diff(t, p.start) : after ? 0 : D.diff(t, p.end)}</span>
          <span className="soft">
            {before ? 'days until your year begins' : after ? 'Your year is complete' : 'days left to bloom'}
          </span>
        </div>
        {before || after ? (
          ''
        ) : (
          <>
            <div style={{ marginTop: '14px' }}>{bar(gone / total, 'year', 'Year elapsed')}</div>
            <p className="soft sm" style={{ marginTop: '7px' }}>
              Day {gone + 1} of {total}
            </p>
          </>
        )}
      </section>
    ),
    aff: () =>
      aff ? (
        <button type="button" className="say-it" data-act="nextAff" onClick={() => setAffNext((n) => n + 1)}>
          <span className="quote" style={{ display: 'block' }}>
            {aff}
          </span>
          {S.affirmations.length > 1 ? <span className="soft sm">Tap for another</span> : ''}
        </button>
      ) : (
        ''
      ),
    move: () => moveCard(t),
    coming: () =>
      before ? (
        ''
      ) : (
        <section className="card">
          <h3>Coming up</h3>
          {next.length ? (
            <div className="list">{items(next.map(stepRow))}</div>
          ) : (
            <p className="soft">No goal dates in the next few weeks.</p>
          )}
        </section>
      ),
    hard: () => (
      <section className="card">
        <h3>Not feeling it today?</h3>
        <p className="soft" style={{ marginBottom: '12px' }}>
          Open this when you feel behind, guilty or tired.
        </p>
        <a className="btn ghost" href="#hard">
          {icon('heart')}Hard day
        </a>
      </section>
    ),
  };
  const visible = arranged('home').filter((k) => !isOff('home', k)),
    featured = visible.filter((k) => ['college', 'water'].includes(k)),
    on = visible.filter((k) => !featured.includes(k) && k !== 'overview'),
    put = (f) => items(on.filter(f).map((k) => card[k]())),
    left = (k) => k === 'today';
  const foot =
    Cloud.session() || (wait !== null && wait < 14) ? (
      ''
    ) : (
      <p className="soft sm">
        {wait === null ? 'You have not backed up yet.' : `Your last backup was ${wait} days ago.`}{' '}
        {link('Download a backup', 'backup')}
      </p>
    );
  return (
    <>
      <section className="hero dashboard-hero">
        {heroArt()}
        <div>
          <h1 tabIndex="-1">
            {hello}
            {p.name ? <>, {p.name}</> : ''}
          </h1>
          <p>
            {D.long(t)}
            {p.theme ? (
              <>
                <br />
                {p.theme}
              </>
            ) : (
              ''
            )}
          </p>
        </div>
      </section>
      <DateActions />
      {featured.length > 0 && (
        <div className="spotlight">
          {featured.map((k) => (
            <React.Fragment key={k}>{card[k]()}</React.Fragment>
          ))}
        </div>
      )}
      {S.settings.semester?.target && (
        <p className="soft sm">
          <a className="link" href="#college">
            Semester GPA goal · {S.settings.semester.target.toFixed(2)}
          </a>
        </p>
      )}
      <Overview />
      {narrow ? '' : put((k) => k === 'branch')}
      {show.length ? (
        <section className="card back" style={{ margin: '22px 0' }}>
          <h3>Today is a good day to come back</h3>
          <p className="soft">
            You missed {back.length === 1 ? 'one habit' : 'a few habits'} last time. One miss changes nothing,
            so even the small version counts.
          </p>
          <div className="list" style={{ marginTop: '8px' }}>
            {items(show.map((h) => habitRow(h, t)))}
          </div>
        </section>
      ) : (
        ''
      )}
      {narrow ? (
        <div className="stack gap-l" style={{ marginTop: '22px' }}>
          {put(() => true)}
          {foot}
        </div>
      ) : on.some(left) ? (
        <div className="two" style={{ marginTop: '22px' }}>
          <div className="stack gap-l">{put(left)}</div>
          <div className="stack gap-l">
            {put((k) => !left(k) && k !== 'branch')}
            {foot}
          </div>
        </div>
      ) : (
        <div className="auto" style={{ marginTop: '22px', alignItems: 'start' }}>
          {put((k) => k !== 'branch')}
          {foot}
        </div>
      )}
    </>
  );
}

/* ---------- Vision board ---------- */
/* What a picture shows when it opens: real progress and the next thing to do. */

export { HomePage };
