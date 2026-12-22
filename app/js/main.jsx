import { hosted, siteSession, signInPath } from './site.js';
import { startReminders } from './Reminders.jsx';
import { rollover } from './planning.js';
import { finishTimer } from './views/Focus.jsx';
import React from 'react';
import { btn, at } from './widgets.jsx';
import { tabs, nav, brand, pageName, NAV } from './views/navigation.jsx';
import { blossom, icon } from './illustrations.jsx';
import { Cloud } from './cloud.js';
import { S, D, Calc, num, saveState, commit, clamp, KEY, loadState, applyAdd, Photos } from './store.js';
import { Welcome } from './views/Welcome.jsx';
import { PAGES } from './routes.js';
import { Look } from './look.js';
import { $, animateValues, toast } from './ui.jsx';
import { Wind, arrive, dayDone, celebrate } from './motion.js';
import { ACT } from './actions.jsx';
import { Sync } from './sync.js';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';

const root = createRoot(document.getElementById('app'));
class PageBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <>
        <h1>Something went wrong here</h1>
        <p>Download a backup, then try another page.</p>
        {btn('Download backup', 'backup')}
      </>
    );
  }
}

function Navigation({ page, children }) {
  const current = page === 'goal' ? 'goals' : page;
  const shortcuts = tabs();
  const currentPage = (k) => (k === current ? 'page' : undefined);
  return (
    <>
      <div className="shell">
        <nav className="side" aria-label="Main">
          <a className="brand" href="#home">
            <svg viewBox="-26 -26 52 52" aria-hidden="true">
              {blossom(1)}
            </svg>
            {brand()}
          </a>
          {nav().map(([k, label]) => (
            <a key={k} className="nav" href={'#' + k} aria-current={currentPage(k)}>
              {icon(k)}
              {label}
            </a>
          ))}
          <a className="nav hard" href="#hard">
            {icon('heart')}Hard day
          </a>
          {Cloud.session() && (
            <a className="cloud" href="#settings" data-cloud={Cloud.state}>
              {Cloud.SAY[Cloud.state]}
            </a>
          )}
        </nav>
        <main id="main">{children}</main>
      </div>
      <nav className="tabs" aria-label="Main">
        {shortcuts.map((k) => (
          <a key={k} href={'#' + k} aria-current={currentPage(k)}>
            {icon(k)}
            {pageName(k)}
          </a>
        ))}
        <button type="button" {...at('more')} aria-current={shortcuts.includes(current) ? undefined : 'page'}>
          {icon('more')}More
        </button>
      </nav>
    </>
  );
}

function App({ page, arg, route }) {
  if (!S) return <Welcome />;
  const Page = PAGES[page];
  const content = (
    <PageBoundary key={route}>
      <Page arg={arg} />
    </PageBoundary>
  );
  return page === 'hard' ? content : <Navigation page={page}>{content}</Navigation>;
}
let lastRoute = null,
  lastDay = D.today(),
  tapped = null;
const dark = matchMedia('(prefers-color-scheme: dark)');

function applyTheme() {
  const s = S ? S.settings : { mode: 'auto' },
    r = document.documentElement;
  r.toggleAttribute('data-dark', s.mode === 'dark' || (s.mode === 'auto' && dark.matches));
  Look.apply(r.hasAttribute('data-dark'));
  $('#scene').hidden = !!S && !s.sky;
  $('meta[name=theme-color]').content = getComputedStyle(r).getPropertyValue('--bg').trim();
  Wind.check();
}
function render(fresh) {
  const [page = '', arg] = location.hash
      .slice(1)
      .split('/')
      .map((x) => {
        try {
          return decodeURIComponent(x);
        } catch {
          return '';
        }
      }),
    route = location.hash,
    moved = fresh || route !== lastRoute;
  applyTheme();
  /* Redrawing must not restart endless movement, so it always begins at the same moment in time. */
  document.documentElement.style.setProperty('--now', -performance.now() / 1000 + 's');
  if (!S) {
    flushSync(() => root.render(<App />));
    document.title = 'Bloom';
    lastRoute = null;
    return;
  }
  const key = Object.hasOwn(PAGES, page) ? page : 'home',
    el = document.activeElement,
    keep = !moved && el && el.dataset ? [el.dataset.act, el.dataset.a, el.id] : null,
    scroll = document.querySelector('.heat')?.scrollLeft;
  Calc.build();
  flushSync(() => root.render(<App page={key} arg={arg} route={route} />));
  document.title =
    (key === 'goal'
      ? 'Goal'
      : key === 'hard'
        ? 'Hard day'
        : S.settings.names[key] || NAV.find((n) => n[0] === key)[1]) +
    ' · ' +
    brand();
  const heat = $('.heat');
  if (heat)
    heat.scrollLeft = moved ? Math.max(0, (D.diff(S.profile.start, D.today()) / 7) * 15 - 200) : scroll || 0;
  if (moved) {
    scrollTo(0, 0);
    const m = $('#main') || $('.solo .card');
    if (m) m.classList.add('enter');
    if (lastRoute !== null) $('h1')?.focus({ preventScroll: true });
  } else if (keep && (keep[0] || keep[2])) {
    const n = keep[0]
      ? [...document.querySelectorAll(`[data-act="${keep[0]}"]`)].find((x) => x.dataset.a === keep[1])
      : document.getElementById(keep[2]);
    if (n) n.focus({ preventScroll: true });
  }
  if (!moved && tapped) {
    const n = [...document.querySelectorAll(`[data-act="${tapped[0]}"]`)].find(
      (x) => (x.dataset.a || '') === tapped[1],
    );
    if (n) {
      n.classList.remove('pop');
      void n.offsetWidth;
      n.classList.add('pop');
    }
  }
  lastRoute = route;
  animateValues();
  if (moved) arrive();
}

addEventListener('hashchange', () => {
  if ($('#dlg').open) $('#dlg').close();
  Cloud.followLink();
  render();
});
function dispatchAction(e) {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const k = b.dataset.act,
    f = ACT[k];
  if (!f) return;
  const ticking = /^(habit|tiny|task)$/.test(k),
    was = ticking && dayDone();
  tapped = [k, b.dataset.a || ''];
  try {
    f(b.dataset.a ? b.dataset.a.split('|') : [], b, e);
  } finally {
    tapped = null;
  }
  if (ticking && !was && dayDone()) celebrate();
}

addEventListener('click', (e) => {
  if (e.target.id === 'dlg') {
    const r = e.target.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      if (!$('form', e.target)) e.target.close();
  }
});
/* Health numbers save while typing, without redrawing under the cursor. */
addEventListener('input', (e) => {
  const k = e.target.dataset.health;
  if (k) {
    const v = e.target.value.trim(),
      h = (S.health[e.target.dataset.date] = S.health[e.target.dataset.date] || {});
    if (v === '' || num(v) < 0) delete h[k];
    else h[k] = num(v);
    if (!Object.keys(h).length) delete S.health[e.target.dataset.date];
    saveState();
  }
});
addEventListener('change', (e) => {
  if ('tint' in e.target.dataset)
    return commit(() => {
      S.settings.tint = e.target.value;
      S.settings.seasons = false;
    });
  if (e.target.dataset.health) setTimeout(() => render(), 0);
});
/* Tooltips for charts and the heatmap. */
const tip = (e) => {
  const t = $('#tip'),
    g = e.target.closest && e.target.closest('[data-tip]');
  if (!g) return t.classList.remove('on');
  t.textContent = g.dataset.tip;
  t.classList.add('on');
  const r = g.getBoundingClientRect(),
    w = t.offsetWidth,
    h = t.offsetHeight;
  t.style.left = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8) + 'px';
  t.style.top = (r.top - h - 8 < 4 ? r.top + 24 : r.top - h - 8) + 'px';
};
addEventListener('pointerover', tip);
addEventListener('focusin', tip);
addEventListener('focusout', () => $('#tip').classList.remove('on'));
addEventListener('scroll', () => $('#tip').classList.remove('on'), true);
/* Another tab saved something, the day changed, or the screen changed size. */
addEventListener('storage', (e) => {
  if (e.key === KEY || e.key === null) {
    loadState();
    if (!$('#dlg').open) render();
  }
});
const newDay = () => {
  if (!document.hidden && D.today() !== lastDay && !$('#dlg').open) {
    lastDay = D.today();
    rollover();
    render();
  }
};
document.addEventListener('visibilitychange', newDay);
setInterval(newDay, 20000);
dark.addEventListener('change', () => applyTheme());
matchMedia('(max-width:820px)').addEventListener('change', () => {
  if (!$('#dlg').open) render();
});

(async () => {
  if (hosted) {
    try {
      await siteSession();
    } catch (error) {
      root.render(
        <div className="solo">
          <section className="card stack">
            <h1>Bloom</h1>
            <p>
              {error instanceof TypeError ? 'Connect to the internet to open your planner.' : error.message}
            </p>
            <a className="btn" target="_top" href={signInPath}>
              Sign in with ChatGPT
            </a>
            <button className="link" onClick={() => location.reload()}>
              Try again
            </button>
          </section>
        </div>,
      );
      return;
    }
  }
  loadState();
  try {
    const add = localStorage.getItem('bloom.add');
    if (add && S) {
      localStorage.removeItem('bloom.add');
      if ([].concat(JSON.parse(add)).map(applyAdd).some(Boolean)) {
        saveState();
        setTimeout(() => toast('Your plan is updated.'), 600);
      }
    }
  } catch (e) {
    console.error(e);
  }
  await Photos.loadAll();
  if (Cloud.session()) Cloud.show('saving');
  render(true);
  rollover();
  finishTimer();
  setInterval(finishTimer, 1000);
  Sync.start();
  Cloud.start();
  startReminders();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol.startsWith('http'))
    navigator.serviceWorker.register('sw.js').catch(console.warn);
})();
export { render, dispatchAction };

navigator.serviceWorker?.addEventListener('message', ({ data }) => {
  if (data?.type === 'open-reminder' && !document.querySelector('#dlg').open) location.hash = data.route;
});
