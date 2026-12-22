import React from 'react';
import { D, S, DAYS, Calc } from '../store.js';
import { items, at, check, headBar, btn, empty } from '../widgets.jsx';
import { pageName } from './navigation.jsx';
import { icon } from '../illustrations.jsx';
function HabitsPage({ arg: wk }) {
  const t = D.today(),
    mon = D.valid(wk) ? D.monday(wk) : D.monday(t),
    days = [...Array(7)].map((_, i) => D.add(mon, i));
  const group = (kind) =>
    S.habits.filter((h) => (h.kind === 'block') === (kind === 'block') && !(h.end && h.end < mon));
  const grid = (l) => (
    <div className="hgrid">
      <span className="hh blank"></span>
      {items(
        days.map((d) => (
          <span className={`hh ${d === t ? 'now' : ''}`}>
            {DAYS[D.dow(d)]}
            <span className="num">{+d.slice(8)}</span>
          </span>
        )),
      )}
      <span className="hh blank">Rhythm</span>
      {items(
        l.map((h) => {
          const r = Calc.rhythm(h);
          return (
            <>
              <div className="hn">
                <button type="button" className="t" style={{ textAlign: 'left' }} {...at('editHabit', h.id)}>
                  {h.name}
                  {h.paused ? (
                    <>
                      {' '}
                      <span className="tag">Paused</span>
                    </>
                  ) : (
                    ''
                  )}
                  <span className="s soft sm" style={{ display: 'block' }}>
                    {h.start > t ? 'Starts ' + D.fmt(h.start) : h.tiny ? 'Small version: ' + h.tiny : ''}
                  </span>
                </button>
              </div>
              {items(
                days.map((d) => (
                  <div className={`day ${d === t ? 'now' : ''} ${Calc.due(h, d) ? '' : 'off'}`}>
                    {Calc.due(h, d) ? (
                      d > t ? (
                        <span className="ck" aria-hidden="true">
                          <i style={{ opacity: '.3' }}></i>
                        </span>
                      ) : (
                        check(Calc.got(h, d), `${h.name}, ${D.fmt(d)}`, 'habit', h.id, d)
                      )
                    ) : (
                      ''
                    )}
                  </div>
                )),
              )}
              <div className="hr num" title="Days done, allowing single misses">
                {r || '–'}
              </div>
            </>
          );
        }),
      )}
    </div>
  );
  const heatDays = [];
  for (let d = D.monday(S.profile.start); d <= S.profile.end; d = D.add(d, 1)) heatDays.push(d);
  const lvl = (d) => {
    let due = 0,
      got = 0;
    S.habits.forEach((h) => {
      const g = Calc.got(h, d);
      if (Calc.due(h, d) || g) {
        due++;
        if (g) got++;
      }
    });
    return [due, got];
  };
  const a = group('daily'),
    b = group('block');
  return (
    <>
      {headBar(
        pageName('habits'),
        'Never miss twice. One missed day keeps your rhythm, and the small version always counts.',
        btn(
          <>
            {icon('plus')}
            {'New habit'}
          </>,
          'newHabit',
        ),
      )}
      <div className="row between wrap" style={{ marginBottom: '14px' }}>
        <div className="row" style={{ gap: '4px' }}>
          <a className="ib" href={`#habits/${D.add(mon, -7)}`} aria-label="Previous week">
            {icon('left')}
          </a>
          <strong style={{ fontWeight: '500' }}>
            {D.fmt(mon)} to {D.fmt(days[6])}
          </strong>
          <a className="ib" href={`#habits/${D.add(mon, 7)}`} aria-label="Next week">
            {icon('right')}
          </a>
        </div>
        {btn(S.rest.includes(t) ? 'Undo rest day' : 'Make today a rest day', 'rest', 'ghost small', t)}
      </div>
      {S.habits.length ? (
        <>
          <section className="card">
            <h2>Daily habits</h2>
            {a.length ? grid(a) : <p className="soft">No daily habits this week.</p>}
          </section>
          {b.length ? (
            <section className="card mt">
              <h2>Weekly blocks</h2>
              {grid(b)}
            </section>
          ) : (
            ''
          )}
          <section className="card mt">
            <h2>Your year in days</h2>
            <div className="heat" role="img" aria-label="Year heatmap of habits done each day">
              {items(
                heatDays.map((d) => {
                  if (d < S.profile.start) return <i className="x"></i>;
                  const [due, got] = lvl(d),
                    l = got ? Math.max(1, Math.ceil((got / due) * 4)) : 0;
                  return (
                    <i
                      className={`${l ? 'l' + l : ''} ${d > t ? 'f' : ''}`}
                      data-tip={`${D.fmt(d, { weekday: 'short', day: 'numeric', month: 'short' })}: ${S.rest.includes(d) ? 'rest day' : d > t ? 'still to come' : due ? `${got} of ${due} done` : 'nothing planned'}`}
                    ></i>
                  );
                }),
              )}
            </div>
            <div className="key">
              None
              <span className="heat">
                <i></i>
                <i className="l1"></i>
                <i className="l2"></i>
                <i className="l3"></i>
                <i className="l4"></i>
              </span>
              All done
            </div>
          </section>
        </>
      ) : (
        empty('No habits yet. Start with one tiny one.', btn('Add a habit', 'newHabit'))
      )}
    </>
  );
}

export { HabitsPage };
