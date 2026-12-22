import {calm,$,petals,toast} from './ui.jsx'
import {S,clamp,Calc,D} from './store.js'

/* Movement that belongs to the whole app: petals on the wind, tilting pictures, numbers.
   Everything here switches off for people whose device asks for reduced motion. */

/* ---------- Things drifting behind the cards. The pointer and scrolling are the wind. ---------- */
const circle = r => { const p = new Path2D(); p.arc(0, 0, r, 0, 6.3); return p; };
const DRIFT = {
  petals: { shape: new Path2D('M0-2C-7-7-8-17-3-22L0-19L3-22C8-17 7-7 0-2Z'), cols: ['--p1', '--p1', '--p2'], fall: 26, turn: 1, size: .85 },
  leaves: { shape: new Path2D('M0 12C-9 5-9-7 0-14C9-7 9 5 0 12ZM-.6 12h1.200v6h-1.200Z'), cols: ['--leaf', '--gold', '--bark'], fall: 30, turn: 1, size: .8 },
  stars: { shape: new Path2D('M0-9L2-2L9 0L2 2L0 9L-2 2L-9 0L-2-2Z'), cols: ['--gold', '--gold', '--p1'], fall: 4, twinkle: 1, size: .8 },
  snow: { shape: circle(5), cols: ['--a3', '--a2', '--p1'], fall: 34, size: .8 },
  bubbles: { shape: circle(11), cols: ['--w1', '--p1', '--p2'], fall: -20, line: 1, size: 1 }
};
const Wind = {
  c: null, idle: false, l: [], x: 0, y: 0, raf: 0, last: 0,
  on: () => !calm() && !Wind.idle && !document.hidden && !!Wind.kind(),
  kind: () => DRIFT[S?.settings.seasons && DRIFT[S.settings.scene] ? ['snow','petals','bubbles','leaves'][Math.floor(((new Date().getMonth()+1)%12)/3)] : S ? S.settings.scene : 'petals'],
  size() { const k = Math.min(devicePixelRatio || 1, 1.5), c = Wind.c; c.width = innerWidth * k; c.height = innerHeight * k; c.getContext('2d').setTransform(k, 0, 0, k, 0, 0); },
  one(top) { const z = .45 + Math.random() * .55; return { x: Math.random() * innerWidth, y: top ? -30 : Math.random() * innerHeight, z, a: Math.random() * 6.28, s: (Math.random() - .5) * 1.6, f: Math.random() * 6.28, c: Math.floor(Math.random() * 3) }; },
  colours() { const s = getComputedStyle(document.documentElement); Wind.cols = (Wind.kind() || DRIFT.petals).cols.map(v => s.getPropertyValue(v).trim()); },
  /* Start or stop to match the setting, the device and whether the page is visible. */
  check() {
    if (!Wind.c) { Wind.c = $('#wind'); Wind.size(); }
    Wind.colours(); const n = innerWidth < 820 ? 9 : 20; while (Wind.l.length < n) Wind.l.push(Wind.one()); Wind.l.length = n;
    if (!Wind.on()) { cancelAnimationFrame(Wind.raf); Wind.raf = 0; if (!Wind.idle) Wind.c.getContext('2d').clearRect(0, 0, innerWidth, innerHeight); }
    else if (!Wind.raf) { Wind.last = performance.now(); Wind.raf = requestAnimationFrame(Wind.draw); }
  },
  draw(t) {
    const k = Wind.kind(), g = Wind.c.getContext('2d'), dt = Math.min(.05, (t - Wind.last) / 1000); Wind.last = t; Wind.x *= .96; Wind.y *= .92; g.clearRect(0, 0, innerWidth, innerHeight);
    Wind.l.forEach((p, i) => {
      p.x += (Math.sin(t / 1700 + p.f) * 16 - 9 + Wind.x) * p.z * dt; p.y += (k.fall + Wind.y) * p.z * dt; if (!k.twinkle) p.a += (p.s + Wind.x / 160) * dt; else p.a = 0;
      if (p.y > innerHeight + 30) Wind.l[i] = Wind.one(true); else if (p.y < -40) p.y = innerHeight + 20; if (p.x < -30) p.x = innerWidth + 20; else if (p.x > innerWidth + 30) p.x = -20;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); const w = p.z * k.size * (k.twinkle ? .65 + .35 * Math.sin(t / 700 + p.f * 3) : 1); g.scale(w * (k.turn ? Math.cos(t / 900 * p.z + p.f) : 1), w); g.globalAlpha = .35 + p.z * .4; if (k.line) { g.strokeStyle = Wind.cols[p.c]; g.lineWidth = 1.6; g.stroke(k.shape); } else { g.fillStyle = Wind.cols[p.c]; g.fill(k.shape); } g.restore();
    });
    Wind.raf = requestAnimationFrame(Wind.draw);
  }
};
let scrolled = 0;
addEventListener('scroll', () => { Wind.y = clamp(Wind.y - (scrollY - scrolled) * 1.5, -420, 420); scrolled = scrollY; }, { passive: true });
addEventListener('resize', () => { if (Wind.c) { Wind.size(); Wind.check(); } });
document.addEventListener('visibilitychange', () => Wind.c && Wind.check());

/* After a minute and a half without a touch, all endless movement pauses to save battery. */
let idleT;
const awake = () => { clearTimeout(idleT); idleT = setTimeout(() => still(true), 90000); if (Wind.idle) still(false); };
const still = on => { Wind.idle = on; document.documentElement.classList.toggle('still', on); if (Wind.c) Wind.check(); };
['pointermove', 'pointerdown', 'keydown', 'scroll'].forEach(k => addEventListener(k, awake, { passive: true })); awake();

/* ---------- Pointer: wind, the hero's depth, and pictures that lean towards you ---------- */
let leaning = null;
const upright = () => { if (leaning) { leaning.style.removeProperty('--rx'); leaning.style.removeProperty('--ry'); leaning = null; } };
addEventListener('pointermove', e => {
  if (calm()) return; Wind.x = clamp(Wind.x + e.movementX * 1.1, -260, 260); if (e.pointerType !== 'mouse' || !e.target.closest) return;
  const sc = $('#scene'); sc.style.setProperty('--px', (e.clientX / innerWidth - .5).toFixed(3)); const h = e.target.closest('.hero'), p = e.target.closest('.pin');
  if (h) { const r = h.getBoundingClientRect(); h.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3)); h.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3)); }
  if (p !== leaning) upright();
  if (p) { leaning = p; const r = p.getBoundingClientRect(); p.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 9 + 'deg'); p.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 7 + 'deg'); }
}, { passive: true });
document.addEventListener('pointerleave', upright);

/* ---------- Arriving on a page: pieces rise one after another and numbers fade in ---------- */
function arrive() {
  const m = $('#main'); if (!m || calm()) return;
  [...m.querySelectorAll('.hero,.branch-wrap,.card,.pin,.letter')].forEach((e, i) => e.style.setProperty('--i', Math.min(i, 9)));
  // React owns the text nodes, including the separate number and percent sign.
  // Replacing textContent here detached those nodes and froze later updates.
  for (const el of m.querySelectorAll('.big.num,.ring span')) {
    el.animate?.([{ opacity: 0.55 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
  }
}
/* Everything planned for today is ticked. */
const dayDone = () => { if (!S) return false; const x = Calc.day(D.today()); return x.total > 0 && x.done >= x.total; };
function celebrate() { petals(0, 0, 80, true); toast("Everything for today is done. Rest well, you've earned it."); }

export {Wind,arrive,dayDone,celebrate}
