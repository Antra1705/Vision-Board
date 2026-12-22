import React from 'react';
import { dispatchAction } from './main.jsx';
import { icon, blossom } from './illustrations.jsx';
import { pct, nf } from './ui.jsx';
import { Water } from './water.js';
import { clamp, D, S, num } from './store.js';
import { Sync } from './sync.js';
function items(nodes, separator = '') {
  if (!nodes.length) return null;
  return nodes.map((node, i) => (
    <React.Fragment key={i}>
      {i > 0 ? separator : null}
      {node}
    </React.Fragment>
  ));
}
const at = (act, ...args) => ({ onClick: dispatchAction, 'data-act': act, 'data-a': args.join('|') });
const btn = (label, act, cls = '', ...a) => (
  <button type="button" className={`btn ${cls}`} {...at(act, ...a)}>
    {label}
  </button>
);
const ib = (ic, label, act, ...a) => (
  <button type="button" className="ib" aria-label={label} title={label} {...at(act, ...a)}>
    {icon(ic)}
  </button>
);
const link = (label, act, ...a) => (
  <button type="button" className="link" {...at(act, ...a)}>
    {label}
  </button>
);
const check = (on, label, act, ...a) => (
  <button
    type="button"
    className="ck"
    role="checkbox"
    aria-checked={on === 2 ? 'mixed' : !!on}
    aria-label={label}
    {...at(act, ...a)}
  >
    <i></i>
  </button>
);
const empty = (text, button = '') => (
  <div className="empty">
    <p>{text}</p>
    {button}
  </div>
);
const headBar = (title, text = '', acts = '') => (
  <header className="head">
    <div>
      <h1 tabIndex="-1">{title}</h1>
      {text ? <p>{text}</p> : ''}
    </div>
    <div className="acts">{acts}</div>
  </header>
);

/* Rings and bars remember their last value so they glide instead of jumping. */

const bar = (p, key, label, marks = []) => (
  <div
    className="bar"
    role="progressbar"
    aria-valuemin="0"
    aria-valuemax="100"
    aria-valuenow={pct(p)}
    aria-label={label}
    data-v={(p * 100).toFixed(2)}
    data-vk={key}
  >
    <i></i>
    {items(marks.map((m) => <b style={{ left: `${m}%` }}></b>))}
  </div>
);
const ring = (p, key, size, label, text) => (
  <div className="ring" role="img" aria-label={label} data-v={(p * 100).toFixed(2)} data-vk={key}>
    <svg width={size} height={size} viewBox="0 0 36 36">
      <circle cx="18" cy="18" r="15.915" strokeWidth="2.6" />
      <circle cx="18" cy="18" r="15.915" strokeWidth="2.6" opacity={p <= 0 ? 0 : undefined} />
    </svg>
    <span style={{ fontSize: `${size * 0.27}px` }}>{text ?? pct(p) + '%'}</span>
  </div>
);
const wave = 'M-120 0' + 'q15-6 30 0t30 0'.repeat(5) + 'V150H-120Z',
  CUP = 'M15 10H105L94 137Q93 144 86 144H34Q27 144 26 137Z';
const glassArt = (p) => (
  <svg viewBox="0 -14 120 164" aria-hidden="true">
    <defs>
      <clipPath id="cup">
        <path d={CUP} />
      </clipPath>
    </defs>
    <path d={CUP} className="cup-back" />
    <g clipPath="url(#cup)">
      <g className="lvl">
        <path d={wave} className="w2" />
        <path d={wave} className="w1" />
      </g>
      <rect className="stream" x="57" y="-20" width="6" height="170" rx="3" />
    </g>
    <g className="lvl">
      <g className="float">
        <g transform="translate(60 -5) scale(.62)">{blossom(p)}</g>
      </g>
    </g>
    <path d={CUP} className="cup" />
    <path d="M27 26L34 112" className="shine" />
  </svg>
);
const sipArt = (
  <svg viewBox="0 0 20 24" aria-hidden="true">
    <path d="M3 3H17L15 20Q15 21 14 21H6Q5 21 5 20Z" />
  </svg>
);

function waterCard(d, full) {
  const g = Water.glass(),
    ml = Water.ml(d),
    goal = Water.goal(),
    p = clamp(ml / goal),
    n = Math.ceil(goal / g),
    had = Math.floor(ml / g),
    left = Math.ceil((goal - ml) / g),
    L = (x) => nf(x / 1000);
  const say = !ml
    ? 'Tap the glass each time you finish one.'
    : left > 0
      ? `${left} more ${left === 1 ? 'glass' : 'glasses'} to go.`
      : 'Goal reached, and your blossom is open.';
  const wk = [...Array(7)].map((_, i) => D.add(D.monday(d), i));
  return (
    <section className="card water">
      <div className="row between">
        <h2>Water</h2>
        <div className="row" style={{ gap: '0' }}>
          {ib('minus', `Take away ${g} ml`, 'water', d, -g)}
          {ib('edit', 'Edit water amounts and goal', 'waterEdit', d)}
        </div>
      </div>
      <div className="water-in">
        <button
          type="button"
          className="glass"
          data-v={(p * 100).toFixed(2)}
          data-vk={`water${d}`}
          aria-label={`Drink a glass, ${g} ml. ${L(ml)} of ${L(goal)} litres so far`}
          {...at('water', d, g)}
        >
          {glassArt(p)}
        </button>
        <div className="grow">
          <p aria-live="polite">
            <span className="big num">{L(ml)}</span> <span className="soft">of {L(goal)} litres</span>
          </p>
          <p className="soft sm" style={{ margin: '4px 0 12px' }}>
            {say}
          </p>
          {n <= 12 ? (
            <div className="sips" role="group" aria-label="Glasses today">
              {items(
                [...Array(n)].map((_, i) => (
                  <button
                    type="button"
                    aria-pressed={i < had}
                    aria-label={`${i + 1} ${i ? 'glasses' : 'glass'}`}
                    {...at('waterTo', d, i + 1)}
                  >
                    {sipArt}
                  </button>
                )),
              )}
            </div>
          ) : (
            ''
          )}
          <div className="acts" style={{ marginTop: '12px' }}>
            {btn(full ? 'Add a glass' : '+' + g + ' ml', 'water', 'small', d, g)}
            {btn(full ? 'Bottle, 500 ml' : '+500 ml', 'water', 'ghost small', d, 500)}
          </div>
        </div>
      </div>
      {full ? (
        <div className="wk-water">
          {items(
            wk.map((x) => {
              const v = Water.ml(x),
                i = (
                  <>
                    <i style={{ '--p': `${pct(clamp(v / goal))}%` }}></i>
                    {D.fmt(x, { weekday: 'narrow' })}
                  </>
                );
              return x > D.today() ? (
                <span>{i}</span>
              ) : (
                <a
                  href={`#health/${x}`}
                  aria-current={x === d ? 'date' : undefined}
                  data-tip={`${D.fmt(x)}: ${L(v)} litres`}
                  aria-label={`${D.fmt(x)}, ${L(v)} litres`}
                >
                  {i}
                </a>
              );
            }),
          )}
        </div>
      ) : (
        ''
      )}
    </section>
  );
}
function moveCard(d, full) {
  const h = S.health[d] || {},
    droid = S.settings.phone === 'android',
    g = num(S.settings.moveGoal),
    has = h.steps !== undefined || h.move !== undefined,
    when = S.settings.healthSync;
  if (!full && !has) return '';
  const stat = (v, l) => (
    <div>
      <span className="num" style={{ font: 'var(--hw) calc(27px*var(--hk))/1.1 var(--head)' }}>
        {v === undefined ? '–' : nf(v)}
      </span>
      <span className="soft sm" style={{ display: 'block' }}>
        {l}
      </span>
    </div>
  );
  return (
    <section className="card">
      <h3>{full ? (droid ? 'Steps' : 'From your iPhone') : 'Moved today'}</h3>
      <div className="row" style={{ gap: '20px' }}>
        {g ? ring(clamp(num(h.move) / g), 'move' + d, 92, `Move ${num(h.move)} of ${g} calories`) : ''}
        <div className="row wrap" style={{ gap: '12px 22px' }}>
          {stat(h.steps, 'steps')}
          {stat(h.km, 'km')}
          {stat(h.move, g ? `of ${nf(g)} kcal Move` : 'kcal Move')}
        </div>
      </div>
      {full && droid ? (
        <p className="soft sm" style={{ marginTop: '14px' }}>
          Type today's steps above, from Google Fit, Samsung Health or your watch. Android does not let
          websites read them.
        </p>
      ) : full ? (
        <>
          <div className="row wrap" style={{ marginTop: '16px' }}>
            {btn(Sync.handle || !Sync.can ? 'Sync now' : 'Connect my steps file', 'syncNow', 'small')}
            {btn(g ? 'Change Move goal' : 'Set Move goal', 'moveGoal', 'ghost small')}
            {link('How to set it up', 'syncHelp')}
          </div>
          <p className="soft sm" style={{ marginTop: '10px' }}>
            {when
              ? `Last synced ${new Date(when).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}.`
              : 'Not synced yet.'}
          </p>
        </>
      ) : (
        ''
      )}
    </section>
  );
}
const table = (rows, head) => (
  <details>
    <summary>View as table</summary>
    <table>
      <thead>
        <tr>{items(head.map((h) => <th>{h}</th>))}</tr>
      </thead>
      <tbody>{items(rows.map((r) => <tr>{items(r.map((c) => <td>{c}</td>))}</tr>))}</tbody>
    </table>
  </details>
);
/* pts: [{label, v (number or null), tip}] */
function plot(kind, pts, { max, min = 0, fmt = nf, label, head = ['When', 'Value'], w = 540 }) {
  const W = innerWidth < 820 ? 380 : w,
    H = 210,
    L = 44,
    R = 10,
    T = 12,
    B = 28,
    vals = pts.filter((p) => p.v !== null).map((p) => p.v);
  let hi = max ?? Math.max(...vals, 1);
  if (max === undefined) {
    const m = 10 ** Math.floor(Math.log10(hi));
    hi = (Math.ceil((hi / m) * 2) / 2) * m;
  }
  const y = (v) => T + (H - T - B) * (1 - (v - min) / (hi - min)),
    step = (W - L - R) / Math.max(1, pts.length),
    x = (i) => L + step * (i + 0.5);
  const ticks = [0, 0.5, 1].map((k) => min + (hi - min) * k),
    every = Math.ceil(pts.length / (W < 500 ? 5 : 9));
  let g = (
    <>
      {items(
        ticks.map((t) => (
          <>
            <path className="grid" d={`M${L} ${y(t)}H${W - R}`} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end">
              {fmt(t)}
            </text>
          </>
        )),
      )}
      {items(
        pts.map((p, i) =>
          i % every ? (
            ''
          ) : (
            <text x={x(i)} y={H - 8} textAnchor="middle">
              {p.label}
            </text>
          ),
        ),
      )}
    </>
  );
  if (kind === 'line') {
    let d = '',
      gap = true;
    pts.forEach((p, i) => {
      if (p.v === null) return void (gap = true);
      d += `${gap ? 'M' : 'L'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`;
      gap = false;
    });
    g = (
      <>
        {g}
        <path className="ln" pathLength="1" d={d} />
      </>
    );
  }
  g = (
    <>
      {g}
      {items(
        pts.map((p, i) => {
          if (p.v === null) return '';
          const w = Math.min(24, step - 3),
            h = y(min) - y(p.v),
            r = Math.min(4, h, w / 2);
          const mark =
            kind === 'line' ? (
              <circle className="dot" cx={x(i)} cy={y(p.v)} r="4.5" />
            ) : h > 0 ? (
              <path
                className="col"
                d={`M${x(i) - w / 2} ${y(min)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}Z`}
              />
            ) : (
              ''
            );
          return (
            <g tabIndex="0" data-tip={p.tip || `${p.label}: ${fmt(p.v)}`}>
              {mark}
              <rect className="hit" x={L + step * i} y={T} width={step} height={H - T - B} />
            </g>
          );
        }),
      )}
    </>
  );
  return (
    <>
      <div className="chart">
        <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={label}>
          {g}
        </svg>
      </div>
      {table(
        pts.filter((p) => p.v !== null).map((p) => [p.label, fmt(p.v)]),
        head,
      )}
    </>
  );
}

export { link, items, at, btn, check, ib, headBar, ring, empty, bar, waterCard, moveCard, plot };
