import { Wellness } from './Wellness.jsx';
import React from 'react';
import { S, D, num, find, Calc, Photos } from '../store.js';
import { items, at, headBar, btn, waterCard, moveCard, plot, ib } from '../widgets.jsx';
import { nav3 } from './Calendar.jsx';
import { nf } from '../ui.jsx';
import { habitRow } from './rows.jsx';
import { icon } from '../illustrations.jsx';
import { Cloud } from '../cloud.js';
const metrics = () => {
  const o = {},
    has = (k) => Object.values(S.health).some((h) => h[k] !== undefined);
  if (has('steps')) o.steps = ['Steps', 'a day'];
  if (has('move')) o.move = ['Move', 'kcal'];
  S.settings.trackers.forEach((x) => {
    if (!x.off) o[x.id] = [x.l, x.t === 'scale' ? 'out of 5' : x.u, x.t === 'scale' ? 5 : 0];
  });
  o.water = ['Water', 'litres'];
  return o;
};

function HealthPage({ arg: date }) {
  const [metric, setMetric] = React.useState('sleep');
  const t = D.today(),
    d = D.valid(date) && date <= t ? date : t,
    h = S.health[d] || {},
    days = [...Array(30)].map((_, i) => D.add(t, i - 29)),
    ptsOf = () =>
      days.map((x) => {
        const v = (S.health[x] || {})[hMetric];
        return { label: D.fmt(x), v: v === undefined || v === '' ? null : num(v) };
      });
  const wk = [...Array(7)].map((_, i) => D.add(D.monday(t), i)),
    out = wk.reduce((a, x) => a + num((S.health[x] || {}).out), 0),
    M = metrics();
  const hMetric = M[metric] ? metric : Object.keys(M)[0];
  const [nm, unit, mx] = M[hMetric],
    show = S.settings.trackers.filter((x) => !x.off),
    eat = find(show, 'out');
  const f = (k, l, st) => (
      <div>
        <label htmlFor={`h-${k}`}>{l}</label>
        <input
          id={`h-${k}`}
          type="number"
          min="0"
          step={st}
          inputMode="decimal"
          defaultValue={h[k] ?? ''}
          key={d + k + String(h[k])}
          data-health={k}
          data-date={d}
        />
      </div>
    ),
    pts = ptsOf(),
    has = pts.filter((p) => p.v !== null),
    scale = (k, l) => (
      <div role="group" aria-label={l}>
        <span className="soft" style={{ display: 'block', fontSize: '14.5px', marginBottom: '5px' }}>
          {l}
        </span>
        <div className="scale">
          {items(
            [1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                aria-pressed={h[k] === n}
                aria-label={`${l} ${n} of 5`}
                {...at('hScale', k, n, d)}
              >
                {n}
              </button>
            )),
          )}
        </div>
      </div>
    );
  const hs = S.habits.filter(
    (x) =>
      x.links.some((l) => /health|body|fit|beauty|sport/i.test((find(S.goals, l.goalId) || {}).area || '')) &&
      Calc.due(x, d),
  );
  return (
    <>
      {headBar(
        'Health',
        'How your body and energy are doing.',
        btn('Choose what to track', 'editTrackers', 'ghost'),
      )}
      <section className="card">
        {nav3(
          'health',
          D.add(d, -1),
          d === t ? 'Today' : D.fmt(d, { weekday: 'long', day: 'numeric', month: 'short' }),
          d < t ? D.add(d, 1) : t,
          d !== t,
        )}
        <div className="mlog">
          {items(
            show.map((x) =>
              x.t === 'scale' ? scale(x.id, x.l) : f(x.id, x.l + (x.u ? ', ' + x.u : ''), 'any'),
            ),
          )}
          {S.settings.phone === 'android' && !find(show, 'steps') ? f('steps', 'Steps', 1) : ''}
        </div>
        <p className="soft sm" style={{ marginTop: '14px' }}>
          Saves as you type. Leave anything blank.
        </p>
      </section>
      <div className="half mt">
        {waterCard(d, true)}
        {moveCard(d, true)}
      </div>
      <Wellness date={d} />
      <div className="two mt">
        <section className="card">
          <div className="row between wrap">
            <h2>Last 30 days</h2>
          </div>
          <div className="seg" style={{ marginBottom: '16px' }}>
            {items(
              Object.keys(M).map((k) => (
                <button
                  type="button"
                  aria-pressed={k === hMetric}
                  data-act="hMetric"
                  onClick={() => setMetric(k)}
                >
                  {M[k][0]}
                </button>
              )),
            )}
          </div>
          {has.length ? (
            <>
              <p className="soft sm" style={{ marginBottom: '8px' }}>
                {nm}
                {unit ? ', ' + unit : ''}. Average{' '}
                {nf(
                  +(has.reduce((a, p) => a + p.v, 0) / has.length).toFixed(
                    hMetric === 'steps' || hMetric === 'move' ? 0 : 1,
                  ),
                )}
                .
              </p>
              {plot('line', pts, {
                max: mx === 5 ? 5 : undefined,
                min: hMetric === 'weight' ? Math.floor(Math.min(...has.map((p) => p.v)) - 3) : 0,
                ...(hMetric === 'weight' ? { max: Math.ceil(Math.max(...has.map((p) => p.v)) + 3) } : {}),
                label: nm + ' over 30 days',
                head: ['Day', nm],
              })}
            </>
          ) : (
            <p className="soft">Log {nm.toLowerCase()} above and your trend appears here.</p>
          )}
        </section>
        <div className="stack gap-l">
          {eat ? (
            <section className="card">
              <h3>{eat.l} this week</h3>
              <p className="row">
                <span className="big num">{out}</span>
                <span className="soft">of the {S.settings.outLimit} you are happy with</span>
              </p>
            </section>
          ) : (
            ''
          )}
          <section className="card">
            <h3>Health habits</h3>
            <div className="list">
              {items(hs.map((x) => habitRow(x, d))) || <p className="soft">None planned for this day.</p>}
            </div>
          </section>
        </div>
      </div>
      {S.settings.names.diaryOff ? (
        ''
      ) : (
        <section className="card mt">
          <div className="row between wrap">
            <h2>{S.settings.names.diary || 'Photo diary'}</h2>
            {btn(
              <>
                {icon('plus')}
                {'Add photo'}
              </>,
              'addSkin',
              'ghost small',
            )}
          </div>
          <p className="soft" style={{ marginBottom: '14px' }}>
            One photo a month in the same light.{' '}
            {Cloud.session()
              ? 'Photos are saved privately in your account.'
              : 'Photos stay in this browser only.'}
          </p>
          {S.skin.length ? (
            <div className="shots">
              {items(
                [...S.skin]
                  .sort((a, b) => (a.date < b.date ? 1 : -1))
                  .map((x) => (
                    <figure>
                      {Photos.url[x.photo] ? (
                        <img src={Photos.url[x.photo]} alt={`Photo from ${D.fmt(x.date)}`} />
                      ) : (
                        ''
                      )}
                      <figcaption className="soft sm">
                        {D.fmt(x.date, { day: 'numeric', month: 'short', year: 'numeric' })}
                      </figcaption>
                      {ib('x', 'Remove photo from ' + D.fmt(x.date), 'delSkin', x.id)}
                    </figure>
                  )),
              )}
            </div>
          ) : (
            ''
          )}
        </section>
      )}
    </>
  );
}

export { HealthPage };
