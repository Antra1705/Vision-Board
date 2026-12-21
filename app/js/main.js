'use strict';
/* Routing, drawing the page, and app start-up. */

let lastRoute = null, lastDay = D.today(), tapped = null;
const dark = matchMedia('(prefers-color-scheme: dark)');

function applyTheme() {
  const s = S ? S.settings : { mode: 'auto' }, r = document.documentElement;
  r.toggleAttribute('data-dark', s.mode === 'dark' || (s.mode === 'auto' && dark.matches));
  Look.apply(r.hasAttribute('data-dark')); $('#scene').hidden = !!S && !s.sky;
  $('meta[name=theme-color]').content = getComputedStyle(r).getPropertyValue('--bg').trim(); Wind.check();
}
function shell(page, body) {
  const cur = page === 'goal' ? 'goals' : page, a = ([k, n]) => `<a class="nav" href="#${k}" ${cur === k ? 'aria-current="page"' : ''}>${icon(k)}${n}</a>`, main4 = tabs().map(k => [k, pageName(k)]);
  return `<div class="shell"><nav class="side" aria-label="Main"><a class="brand" href="#home"><svg viewBox="-26 -26 52 52" aria-hidden="true">${blossom(1)}</svg>${esc(brand())}</a>${nav().map(a).join('')}<a class="nav hard" href="#hard">${icon('heart')}Hard day</a>${Cloud.session() ? `<a class="cloud" href="#settings" data-cloud="${Cloud.state}">${Cloud.SAY[Cloud.state]}</a>` : ''}</nav><main id="main">${body}</main></div>
  <nav class="tabs" aria-label="Main">${main4.map(([k, n]) => `<a href="#${k}" ${cur === k ? 'aria-current="page"' : ''}>${icon(k)}${n}</a>`).join('')}<button type="button" ${at('more')} ${main4.some(m => m[0] === cur) ? '' : 'aria-current="page"'}>${icon('more')}More</button></nav>`;
}
function render(fresh) {
  const app = $('#app'), [page = '', arg] = location.hash.slice(1).split('/').map(x => { try { return decodeURIComponent(x); } catch { return ''; } }), route = location.hash, moved = fresh || route !== lastRoute;
  applyTheme();
  /* Redrawing must not restart endless movement, so it always begins at the same moment in time. */
  document.documentElement.style.setProperty('--now', -performance.now() / 1000 + 's');
  if (!S) { app.innerHTML = welcome(); document.title = 'Bloom'; lastRoute = null; return; }
  const key = PAGES[page] ? page : 'home', el = document.activeElement, keep = !moved && el && el.dataset ? [el.dataset.act, el.dataset.a, el.id] : null, scroll = document.querySelector('.heat')?.scrollLeft;
  Calc.build();
  let body; try { body = PAGES[key](arg); } catch (e) { console.error(e); body = headBar('Something went wrong here') + `<p style="margin-bottom:16px">Your data is safe. Download a backup, then try another page.</p>${btn('Download backup', 'backup')}`; }
  app.innerHTML = key === 'hard' ? body : shell(key, body);
  document.title = (key === 'goal' ? 'Goal' : key === 'hard' ? 'Hard day' : S.settings.names[key] || NAV.find(n => n[0] === key)[1]) + ' · ' + brand();
  const heat = $('.heat'); if (heat) heat.scrollLeft = moved ? Math.max(0, D.diff(S.profile.start, D.today()) / 7 * 15 - 200) : scroll || 0;
  if (moved) { scrollTo(0, 0); const m = $('#main') || $('.solo .card'); if (m) m.classList.add('enter'); if (lastRoute !== null) $('h1')?.focus({ preventScroll: true }); }
  else if (keep && (keep[0] || keep[2])) { const n = keep[0] ? [...document.querySelectorAll(`[data-act="${keep[0]}"]`)].find(x => x.dataset.a === keep[1]) : document.getElementById(keep[2]); if (n) n.focus({ preventScroll: true }); }
  if (!moved && tapped) { const n = [...document.querySelectorAll(`[data-act="${tapped[0]}"]`)].find(x => (x.dataset.a || '') === tapped[1]); if (n) n.classList.add('pop'); if (tapped[0] === 'hMetric') $('.chart')?.classList.add('enter'); }
  lastRoute = route; animateValues(); if (moved) arrive();
}

addEventListener('hashchange', () => { if ($('#dlg').open) $('#dlg').close(); render(); });
addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; const k = b.dataset.act, f = ACT[k]; if (!f) return; const ticking = /^(habit|tiny|task)$/.test(k), was = ticking && dayDone(); tapped = [k, b.dataset.a || '']; try { f(b.dataset.a ? b.dataset.a.split('|') : [], b, e); } finally { tapped = null; } if (ticking && !was && dayDone()) celebrate(); });
addEventListener('click', e => { if (e.target.id === 'dlg') { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) if (!$('form', e.target)) e.target.close(); } });
/* Health numbers save while typing, without redrawing under the cursor. */
addEventListener('input', e => {
  const k = e.target.dataset.health;
  if (k) { const v = e.target.value.trim(), h = S.health[e.target.dataset.date] = S.health[e.target.dataset.date] || {}; if (v === '' || num(v) < 0) delete h[k]; else h[k] = num(v); if (!Object.keys(h).length) delete S.health[e.target.dataset.date]; saveState(); }
  if ('jsearch' in e.target.dataset) { jQuery = e.target.value; const l = [...S.journal].filter(j => (jTab === 'all' || j.type === jTab) && Object.values(j.f || {}).join(' ').toLowerCase().includes(jQuery.toLowerCase())).sort((a, b) => a.date < b.date ? 1 : -1); $('#jlist').innerHTML = jList(l); }
});
addEventListener('change', e => { if ('tint' in e.target.dataset) return commit(() => { S.settings.tint = e.target.value; }); if (e.target.dataset.health) setTimeout(() => render(), 0); });
/* Tooltips for charts and the heatmap. */
const tip = e => { const t = $('#tip'), g = e.target.closest && e.target.closest('[data-tip]'); if (!g) return t.classList.remove('on'); t.textContent = g.dataset.tip; t.classList.add('on'); const r = g.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight; t.style.left = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8) + 'px'; t.style.top = (r.top - h - 8 < 4 ? r.top + 24 : r.top - h - 8) + 'px'; };
addEventListener('pointerover', tip); addEventListener('focusin', tip); addEventListener('focusout', () => $('#tip').classList.remove('on')); addEventListener('scroll', () => $('#tip').classList.remove('on'), true);
/* Another tab saved something, the day changed, or the screen changed size. */
addEventListener('storage', e => { if (e.key === KEY || e.key === null) { loadState(); if (!$('#dlg').open) render(); } });
const newDay = () => { if (!document.hidden && D.today() !== lastDay && !$('#dlg').open) { lastDay = D.today(); render(); } };
document.addEventListener('visibilitychange', newDay); setInterval(newDay, 20000);
dark.addEventListener('change', () => applyTheme());
matchMedia('(max-width:820px)').addEventListener('change', () => { if (!$('#dlg').open) render(); });

(async () => {
  loadState();
  try { const add = localStorage.getItem('bloom.add'); if (add && S) { localStorage.removeItem('bloom.add'); if ([].concat(JSON.parse(add)).map(applyAdd).some(Boolean)) { saveState(); setTimeout(() => toast('Your plan is updated.'), 600); } } } catch (e) { console.error(e); }
  await Photos.loadAll(); render(true); Sync.start(); Cloud.start();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(console.warn);
})();
