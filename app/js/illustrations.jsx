import React from 'react';
import { items, at } from './widgets.jsx';
import { clamp, Calc } from './store.js';
import { TREE, ICONS, SCENES } from './art.js';
const drawFlower = (x, y, s, c, o = 1, r = (x * 7) % 72) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${r})`} opacity={o}>
    {items(
      [0, 72, 144, 216, 288].map((a) => (
        <path transform={`rotate(${a})`} d="M0-2C-7-7-8-17-3-22L0-19L3-22C8-17 7-7 0-2Z" fill={c} />
      )),
    )}
    <circle r="3" fill="var(--gold)" />
  </g>
);
const drawPetal = (x, y, r = 20, c = 'var(--p2)') => (
  <ellipse cx={x} cy={y} rx="6" ry="3.4" transform={`rotate(${r} ${x} ${y})`} fill={c} />
);
const drawSparkle = (x, y, s = 1) => (
  <path
    d="M0-7L1.6-1.6L7 0L1.6 1.6L0 7L-1.6 1.6L-7 0L-1.6-1.6Z"
    transform={`translate(${x} ${y}) scale(${s})`}
    fill="var(--gold)"
  />
);
function heroArt() {
  const h = new Date().getHours() + new Date().getMinutes() / 60,
    day = h >= 5.5 && h < 18.5,
    y = 158 - 84 * Math.sin(Math.PI * clamp((h - 5.5) / 13));
  const sky = day ? (
    <circle className="glow" cx="470" cy={y.toFixed(0)} r="58" fill="var(--gold)" opacity=".28" />
  ) : (
    <>
      <path d="M476 58A36 36 0 1 0 512 108A32 32 0 1 1 476 58Z" fill="var(--gold)" opacity=".8" />
      {items(
        [
          [316, 118, 0.8],
          [366, 96, 0.6],
          [398, 156, 0.9],
          [574, 160, 0.7],
          [506, 172, 0.6],
        ].map((s, i) => (
          <g className="star" style={{ '--i': i }}>
            {drawSparkle(...s)}
          </g>
        )),
      )}
    </>
  );
  return (
    <svg
      className="hero-art"
      viewBox="0 0 600 210"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      {...at('shake')}
    >
      <rect width="600" height="210" fill="transparent" />
      <g className="sun">{sky}</g>
      <g className="tree">
        <g className="sway">
          <g fill="none" stroke="var(--bark)" strokeLinecap="round">
            <path d="M610 18C540 30 500 62 420 58S330 40 290 62" strokeWidth="7" />
            <path
              d="M500 50C480 84 450 100 424 120M430 58C410 36 392 28 372 24M560 28C556 70 540 100 536 136"
              strokeWidth="3.5"
            />
          </g>
          {items(
            TREE.map((p, i) => (
              <g className="fl" style={{ '--i': i }}>
                {drawFlower(...p, i % 3 ? 'var(--p1)' : 'var(--p2)')}
              </g>
            )),
          )}
        </g>
        {items(
          [
            [340, 60],
            [480, 66],
            [420, 118],
            [560, 96],
            [380, 34],
            [520, 58],
          ].map((p, i) => (
            <g className="fall" style={{ '--i': i }}>
              {drawPetal(p[0], p[1], p[0] % 90)}
            </g>
          )),
        )}
      </g>
    </svg>
  );
}

/* ---------- Vision board scenes, 400 x 500 ---------- */
function blossom(p, faded) {
  const c = p >= 1 ? 'var(--p2)' : 'var(--p1)';
  if (faded)
    return <circle r="7" fill="var(--bg)" stroke="var(--bark)" strokeWidth="2" strokeDasharray="3 3" />;
  if (p <= 0)
    return (
      <>
        <path d="M0 8C-8 4-8-8 0-15C8-8 8 4 0 8Z" fill="var(--p2)" />
        <path d="M-6 4Q0 12 6 4L4 11H-4Z" fill="var(--leaf)" />
      </>
    );
  const k = 0.62 + 0.75 * p,
    w = 0.5 + 0.5 * p;
  return (
    <g transform={`scale(${k})`}>
      {items(
        [0, 72, 144, 216, 288].map((a) => (
          <path
            transform={`rotate(${a}) scale(${w} 1)`}
            d="M0-2C-8-7-9-17-3-22L0-19L3-22C9-17 8-7 0-2Z"
            fill={c}
          />
        )),
      )}
      <circle r="3.4" fill="var(--gold)" />
    </g>
  );
}
function branchArt(goals, tall) {
  const n = Math.max(1, goals.length),
    W = tall ? 360 : 1000,
    H = tall ? Math.max(420, n * 54 + 60) : 296;
  const at = (t) =>
    tall
      ? [180 + Math.sin(t * 7) * 26, H - 20 - t * (H - 60)]
      : [20 + t * 950, 164 - t * 34 + Math.sin(t * 6.5) * 22];
  let main = '';
  for (let i = 0; i <= 50; i++) {
    const p = at(i / 50);
    main += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
  }
  const twigs = [],
    blooms = [];
  goals.forEach((g, i) => {
    const t = (i + 0.55) / n,
      a = at(t),
      side = i % 2 ? 1 : -1,
      q = Calc.goal(g),
      off = Calc.locked(g) || g.status === 'paused';
    const b = tall ? [a[0] + side * 44, a[1] - 14] : [a[0] + 14, a[1] + side * (40 + (i % 4 > 1 ? 10 : 0))];
    twigs.push(
      <path
        pathLength="1"
        d={`M${a[0]} ${a[1]}Q${tall ? a[0] + side * 24 : a[0] + 2} ${tall ? a[1] - 2 : a[1] + side * 22} ${b[0]} ${b[1]}`}
      />,
    );
    const label = g.short || g.title,
      pc = Math.round(q * 100),
      state = Calc.locked(g) ? 'locked' : g.status === 'paused' ? 'paused' : pc + '%';
    const align = tall ? (side > 0 ? 'start' : 'end') : 'middle';
    blooms.push(
      <a href={`#goal/${g.id}`} className="bl" aria-label={`${g.title}, ${state}`}>
        <g transform={`translate(${b[0].toFixed(1)} ${b[1].toFixed(1)})`}>
          <circle r="30" fill="transparent" />
          <g className="bl-f">
            <g className="bl-in" style={{ '--i': i }}>
              <g className={off ? '' : 'bl-s'}>{blossom(q, off)}</g>
            </g>
          </g>
          <text
            x={tall ? side * 34 : 0}
            y={tall ? 0 : side > 0 ? 46 : -51}
            textAnchor={align}
            className="bl-n"
          >
            {label}
          </text>
          <text
            x={tall ? side * 34 : 0}
            y={tall ? 17 : side > 0 ? 62 : -35}
            textAnchor={align}
            className="bl-p"
          >
            {state}
          </text>
        </g>
      </a>,
    );
  });
  return (
    <svg
      className="branch"
      viewBox={`0 0 ${W} ${H}`}
      role="group"
      aria-label="Your goals as blossoms on a branch"
    >
      <g className="grow-line" fill="none" stroke="var(--bark)" strokeLinecap="round" strokeLinejoin="round">
        <path pathLength="1" d={main} strokeWidth="7" />
        <g strokeWidth="3">{items(twigs)}</g>
      </g>
      {items(blooms)}
    </svg>
  );
}

/* ---------- Small line icons ---------- */
const icon = (n) => (
  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d={ICONS[n] || ''} />
  </svg>
);

function sceneArt(k) {
  const scene = Object.hasOwn(SCENES, k) ? SCENES[k] : SCENES.bloom;
  // Only the static, bundled artwork supplies SVG paths.
  return (
    <svg
      viewBox="0 0 400 500"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={scene.name}
      dangerouslySetInnerHTML={{ __html: scene.d() }}
    />
  );
}
export { blossom, icon, heroArt, branchArt, sceneArt };
