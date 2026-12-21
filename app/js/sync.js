'use strict';
/* Steps, distance and Move calories from an iPhone.
   Websites cannot read Apple Health, so an iPhone Shortcut writes a small text file to iCloud Drive
   and Bloom reads that file. Nothing is sent anywhere else. */

const Sync = {
  handle: null, ready: false, can: 'showOpenFilePicker' in window,
  KEYS: { steps: /^(steps?|step count)\b/i, move: /^(move|active energy|active calories)\b/i, km: /^(km|distance|walking)/i },

  /* Accepts lines like: steps 2027-01-04 = 8,214   or   move 4 Jan 2027 at 12:00 AM = 312.5 kcal */
  day(s) {
    const M = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], mk = (y, m, d) => { const x = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return D.valid(x) ? x : ''; };
    let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return mk(m[1], m[2], m[3]);
    const full = y => y.length === 2 ? '20' + y : y, mon = w => M.indexOf(w.slice(0, 3).toLowerCase()) + 1;
    m = s.match(/(\d{1,2})(?:st|nd|rd|th)?[ -]([A-Za-z]{3,9})\.?,?[ -](\d{4})/); if (m && mon(m[2])) return mk(m[3], mon(m[2]), m[1]);
    m = s.match(/([A-Za-z]{3,9})\.? (\d{1,2}),? (\d{4})/); if (m && mon(m[1])) return mk(m[3], mon(m[1]), m[2]);
    m = s.match(/(\d{1,2})[/.](\d{1,2})[/.](\d{4}|\d{2})(?!\d)/); return m ? mk(full(m[3]), m[2], m[1]) : '';
  },
  parse(text) {
    const best = {}, seen = {}; let repeats = 0;
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim(), i = line.lastIndexOf('='); if (i < 0) continue;
      const k = Object.keys(Sync.KEYS).find(x => Sync.KEYS[x].test(line)), d = Sync.day(line.slice(0, i)), m = line.slice(i + 1).match(/(\d[\d,]*(?:\.\d+)?)\s*([A-Za-z]*)/);
      if (!k || !d || !m || d > D.today()) continue;
      let v = parseFloat(m[1].replace(/,/g, '')); const u = m[2].toLowerCase();
      if (k === 'km') { if (/^mi/.test(u)) v *= 1.609344; else if (u === 'm') v /= 1000; }
      if (k === 'move' && u === 'kj') v /= 4.184;
      if (!(v >= 0) || v > 200000) continue;
      v = k === 'km' ? Math.round(v * 100) / 100 : Math.round(v); const id = k + d; if (seen[id]) repeats++; seen[id] = 1; best[id] = { d, k, v: Math.max(v, (best[id] || { v: 0 }).v) };
    }
    return { rows: Object.values(best), repeats };
  },
  /* Totals only grow through a day, so the larger number is the newer one. */
  apply(rows) {
    let days = new Set(), ticked = 0;
    rows.forEach(({ d, k, v }) => {
      const h = S.health[d] = S.health[d] || {}, was = num(h[k]); if (v <= was) { if (h[k] === undefined) h[k] = v; return; }
      h[k] = v; days.add(d);
      S.habits.forEach(b => { if (b.auto && b.auto.k === k && was < b.auto.min && v >= b.auto.min && Calc.due(b, d) && Calc.got(b, d) !== 1) { (S.log[d] = S.log[d] || {})[b.id] = 1; ticked++; } });
    });
    S.settings.healthSync = new Date().toISOString(); return { days: days.size, ticked };
  },
  take(text, quiet) {
    if (!S) return; const { rows, repeats } = Sync.parse(text);
    if (!rows.length) { if (!quiet) toast('No steps were found in that file. Check it has lines like: steps 2027-01-04 = 8214'); return; }
    let r; commit(() => { r = Sync.apply(rows); });
    if (repeats > 3) return toast('Some days appear many times. In your Shortcut, set Group By to Day so totals are right.');
    if (!quiet || r.days) toast(r.days ? `${r.days} ${r.days === 1 ? 'day' : 'days'} updated from your phone${r.ticked ? `, ${r.ticked} ${r.ticked === 1 ? 'habit' : 'habits'} ticked` : ''}.` : 'Already up to date.');
  },

  /* Remember which file to read (desktop Chrome and Edge only). */
  store: (mode, fn) => new Promise((ok, no) => { const o = indexedDB.open('bloom-files', 1); o.onupgradeneeded = () => o.result.createObjectStore('f'); o.onerror = () => no(o.error); o.onsuccess = () => { const db = o.result, t = db.transaction('f', mode), r = fn(t.objectStore('f')); t.oncomplete = () => { db.close(); ok(r.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }; }),
  async start() { if (!Sync.can) return; try { Sync.handle = await Sync.store('readonly', s => s.get('health')) || null; await Sync.quiet(); } catch (e) { console.warn(e); } if (Sync.handle && S && !$('#dlg').open) render(); },
  /* Read without asking, if the browser still has permission. */
  async quiet() { if (!Sync.handle || !S || $('#dlg').open) return; Sync.ready = await Sync.handle.queryPermission({ mode: 'read' }) === 'granted'; if (Sync.ready) await Sync.read(true); },
  async read(quiet) { try { Sync.take(await (await Sync.handle.getFile()).text(), quiet); } catch (e) { console.warn(e); if (!quiet) toast('That file could not be read. Run the Shortcut on your phone, then try again.'); } },
  async connect() {
    try { const [h] = await showOpenFilePicker({ types: [{ description: 'Steps file', accept: { 'text/plain': ['.txt'] } }] }); Sync.handle = h; Sync.ready = true; await Sync.store('readwrite', s => s.put(h, 'health')).catch(e => console.warn('Could not remember the file', e)); await Sync.read(); render(); }
    catch (e) { if (e.name !== 'AbortError') { console.warn(e); Sync.pick(); } }
  },
  async now() { if (!Sync.handle) return Sync.can ? Sync.connect() : Sync.pick(); if (await Sync.handle.requestPermission({ mode: 'read' }) !== 'granted') return toast('Allow Bloom to view the file, then sync again.'); Sync.ready = true; await Sync.read(); },
  forget() { Sync.handle = null; Sync.ready = false; indexedDB.deleteDatabase('bloom-files'); },
  pick() { const i = $('#steps'); i.value = ''; i.onchange = async () => i.files[0] && Sync.take(await i.files[0].text()); i.click(); }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) Sync.quiet().catch(console.warn); });

/* ---------- Move ring ---------- */
function moveCard(d, full) {
  const h = S.health[d] || {}, droid = S.settings.phone === 'android', g = num(S.settings.moveGoal), has = h.steps !== undefined || h.move !== undefined, when = S.settings.healthSync;
  if (!full && !has) return '';
  const stat = (v, l) => `<div><span class="num" style="font:var(--hw) calc(27px*var(--hk))/1.1 var(--head)">${v === undefined ? '–' : nf(v)}</span><span class="soft sm" style="display:block">${l}</span></div>`;
  return `<section class="card"><h3>${full ? droid ? 'Steps' : 'From your iPhone' : 'Moved today'}</h3><div class="row" style="gap:20px">${g ? ring(clamp(num(h.move) / g), 'move' + d, 92, `Move ${num(h.move)} of ${g} calories`) : ''}<div class="row wrap" style="gap:12px 22px">${stat(h.steps, 'steps')}${stat(h.km, 'km')}${stat(h.move, g ? `of ${nf(g)} kcal Move` : 'kcal Move')}</div></div>
  ${full && droid ? `<p class="soft sm" style="margin-top:14px">Type today's steps above, from Google Fit, Samsung Health or your watch. Android does not let websites read them.</p>` : full ? `<div class="row wrap" style="margin-top:16px">${btn(Sync.handle || !Sync.can ? 'Sync now' : 'Connect my steps file', 'syncNow', 'small')}${btn(g ? 'Change Move goal' : 'Set Move goal', 'moveGoal', 'ghost small')}${link('How to set it up', 'syncHelp')}</div><p class="soft sm" style="margin-top:10px">${when ? `Last synced ${new Date(when).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}.` : 'Not synced yet.'}</p>` : ''}</section>`;
}
const syncGuide = () => {
  const li = l => `<ol style="padding-left:22px;display:grid;gap:10px;margin:10px 0 24px">${l.map(x => `<li>${x}</li>`).join('')}</ol>`, c = x => `<code style="background:color-mix(in srgb,var(--p1) 26%,transparent);padding:1px 6px;border-radius:5px">${x}</code>`;
  return `<h2 style="margin-bottom:8px">Sync steps from your iPhone</h2><p class="soft" style="margin-bottom:20px">Websites can't open Apple Health, so a Shortcut on your phone saves your numbers to iCloud Drive and Bloom reads them.</p>
  <h3>1. Make the Shortcut, once</h3>${li([`Open <b>Shortcuts</b>, tap <b>+</b> and name it Bloom Sync.`, `Add <b>Find Health Samples</b>. Set the type to <b>Steps</b>, add the filter <b>Start Date is in the last 7 days</b>, and set <b>Group By</b> to <b>Day</b>.`, `Add <b>Repeat with Each</b>. Inside it, add a <b>Text</b> action and write ${c('steps')}, a space, the <b>Repeat Item</b>, ${c('=')}, and <b>Repeat Item</b> again. Tap the first one and choose <b>Start Date</b>. Tap the second and choose <b>Value</b>.`, `Do steps 2 and 3 again for <b>Active Energy</b>, writing ${c('move')}, and for <b>Walking + Running Distance</b>, writing ${c('km')}.`, `At the end, add one more <b>Text</b> with the three <b>Repeat Results</b>, each on its own line.`, `Add <b>Save File</b>. Turn off <b>Ask Where to Save</b>, choose the <b>Shortcuts</b> folder in iCloud Drive, name it ${c('bloom-health.txt')}, and turn on <b>Overwrite If File Exists</b>.`, `Run it once and allow Health access.`])}
  <p style="margin-bottom:24px">The file should have lines like this:<br>${c('steps 4 Jan 2027 = 8214')}<br>${c('move 4 Jan 2027 = 312')}<br>${c('km 4 Jan 2027 = 5.6')}</p>
  <h3>2. Make it run by itself</h3>${li([`In Shortcuts, open <b>Automation</b>, tap <b>+</b> and choose <b>App</b>.`, `Pick an app you open every evening, choose <b>Is Opened</b> and <b>Run Immediately</b>, then select Bloom Sync.`])}<p class="soft" style="margin-bottom:24px">A set time also works, but only while your phone is unlocked, because Health is locked with it.</p>
  <h3>3. Connect Bloom</h3>${li([`<b>Laptop:</b> in Chrome, open Health, choose <b>Connect my steps file</b>, then iCloud Drive, Shortcuts, bloom-health.txt. Chrome may ask to allow it again on later visits.`, `<b>Phone:</b> if you are logged in on both, your laptop's numbers appear by themselves. You can also tap <b>Sync now</b> and pick the same file from iCloud Drive.`, `Set your Move goal to match the one in the Fitness app.`])}`;
};
