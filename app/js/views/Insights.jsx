import { Report } from './Focus.jsx';
import React from 'react';
import { S, Photos, D, Calc } from '../store.js';
import { headBar, btn, items, ib, bar, plot } from '../widgets.jsx';
import { pageName } from './navigation.jsx';
import { icon, blossom } from '../illustrations.jsx';
import { bloomPercent, pct } from '../ui.jsx';
const wins = () =>
  [
    ...S.goals
      .filter((g) => g.result === 'yes')
      .map((g) => ({ date: g.resultDate, t: g.title, s: g.result_text || 'Goal achieved', big: 1 })),
    ...S.goals.flatMap((g) =>
      g.actions.flatMap((a) =>
        a.type === 'count' ? [] : a.done ? [{ date: a.done, t: a.title, s: g.title }] : [],
      ),
    ),
    ...S.bucket
      .filter((b) => b.done)
      .map((b) => ({ date: b.done, t: b.title, s: 'Bucket list', photo: b.photo })),
    ...S.moments.map((m) => ({ ...m, t: m.title, s: m.note || 'Memorable moment', id: m.id })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1));
function WinsPage() {
  const w = wins();
  return (
    <>
      {headBar(
        pageName('wins'),
        'Goals reached, steps finished and moments you want to keep.',
        btn(
          <>
            {icon('plus')}
            {'Add a moment'}
          </>,
          'editWin',
        ),
      )}
      <div className="two">
        <section className="card">
          <h2>This year</h2>
          {w.length ? (
            <div className="list">
              {items(
                w.map((x) => (
                  <div className="item">
                    <svg
                      width={x.big ? 52 : 34}
                      height={x.big ? 52 : 34}
                      viewBox="-30 -30 60 60"
                      aria-hidden="true"
                    >
                      {blossom(x.big ? 1 : 0.6)}
                    </svg>
                    {x.photo && Photos.url[x.photo] ? (
                      <img className="thumb" src={Photos.url[x.photo]} alt="" />
                    ) : (
                      ''
                    )}
                    <div className="grow t">
                      {x.big ? <h3>{x.t}</h3> : x.t}
                      <span className="s">
                        {D.fmt(x.date)} · {x.s}
                      </span>
                    </div>
                    {x.id ? ib('edit', 'Edit ' + x.t, 'editWin', x.id) : ''}
                  </div>
                )),
              )}
            </div>
          ) : (
            <p className="soft">Finish a step, tick off a dream or add a moment, and it will bloom here.</p>
          )}
        </section>
        <section className="card back">
          <div className="row between">
            <h2>Already true</h2>
            {ib('plus', 'Add proof', 'editProof')}
          </div>
          <p className="soft" style={{ marginBottom: '6px' }}>
            What you had done before this year even began.
          </p>
          <div className="list">
            {items(
              S.proof.map((p) => (
                <div className="item">
                  <p className="grow t">{p.text}</p>
                  {ib('edit', 'Edit proof', 'editProof', p.id)}
                </div>
              )),
            ) || <p className="soft">Add things you have already done.</p>}
          </div>
        </section>
      </div>
    </>
  );
}

/* ---------- Insights ---------- */
function InsightsPage() {
  const t = D.today(),
    r30 = Calc.rate(D.add(t, -29), t),
    rPrev = Calc.rate(D.add(t, -59), D.add(t, -30)),
    active = Object.keys(S.log).filter((d) => Object.values(S.log[d]).some(Boolean)).length,
    mon = D.monday(t);
  const weeks = [...Array(12)].map((_, i) => {
      const s = D.add(mon, -7 * (11 - i)),
        r = D.add(s, 6) < S.profile.start ? null : Calc.rate(s, D.add(s, 6));
      return { label: D.fmt(s), v: r === null ? null : pct(r) };
    }),
    has = weeks.some((w) => w.v !== null);
  const hs = S.habits.map((h) => ({ h, r: Calc.rate(D.add(t, -29), t, [h]) })).filter((x) => x.r !== null),
    P = (v) => Math.round(v) + '%';
  const months = [...Array(12)]
    .map((_, i) => D.addMonth(D.month(S.profile.start), i))
    .map((m) => ({
      label: D.fmt(m + '-01', { month: 'short' }),
      v: wins().filter((w) => D.month(w.date) === m).length,
    }));
  const hbar = (label, p, key, href) => (
    <>
      <span className="hl t">
        {href ? (
          <a href={href} style={{ color: 'inherit' }}>
            {label}
          </a>
        ) : (
          label
        )}
      </span>
      {bar(p, key, label)}
      <span className="num sm" style={{ textAlign: 'right' }}>
        {pct(p)}%
      </span>
    </>
  );
  return (
    <>
      {headBar(pageName('insights'), 'Only ever compared with your own past.')}
      <Report />
      <div className="stats">
        <div>
          <span className="big num bloom-percent">{bloomPercent(Calc.overall())}</span>
          <span className="soft">of your active goals, on average</span>
        </div>
        <div>
          <span className="big num">{r30 === null ? '–' : pct(r30) + '%'}</span>
          <span className="soft">
            consistency, last 30 days
            {r30 !== null && rPrev !== null ? `, ${pct(rPrev)}% in the 30 before` : ''}
          </span>
        </div>
        <div>
          <span className="big num">{active}</span>
          <span className="soft">days you showed up</span>
        </div>
        <div>
          <span className="big num">{Calc.comebacks()}</span>
          <span className="soft">times you came back after a miss</span>
        </div>
      </div>
      <div className="half">
        <section className="card">
          <h2>Weekly consistency</h2>
          {has ? (
            plot('line', weeks, {
              w: 430,
              max: 100,
              fmt: P,
              label: 'Share of planned habits done each week',
              head: ['Week of', 'Consistency'],
            })
          ) : (
            <p className="soft">This begins with your first week of habits.</p>
          )}
        </section>
        <section className="card">
          <h2>Things you finished</h2>
          {months.some((m) => m.v) ? (
            plot('col', months, {
              w: 430,
              max: Math.max(4, Math.ceil(Math.max(...months.map((m) => m.v)) / 2) * 2),
              label: 'Achievements each month',
              head: ['Month', 'Finished'],
            })
          ) : (
            <p className="soft">Finished steps, goals and moments are counted here by month.</p>
          )}
        </section>
        <section className="card">
          <h2>Goals</h2>
          <div className="hb">
            {items(
              S.goals
                .filter((g) => !Calc.locked(g) && g.status !== 'paused')
                .map((g) => hbar(g.short || g.title, Calc.goal(g), 'g' + g.id, '#goal/' + g.id)),
            ) || <p className="soft">No goals yet.</p>}
          </div>
        </section>
        <section className="card">
          <h2>Habits, last 30 days</h2>
          {hs.length ? (
            <div className="hb">{items(hs.map((x) => hbar(x.h.name, x.r, 'r' + x.h.id)))}</div>
          ) : (
            <p className="soft">Tick your first habit and it appears here.</p>
          )}
        </section>
      </div>
    </>
  );
}

export { WinsPage, InsightsPage };
