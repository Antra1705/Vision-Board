'use strict';
/* Dates, saved state, and every number derived from real actions. */

const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : 0; };

/* ---------- Dates (always local, stored as YYYY-MM-DD) ---------- */
const D = {
  iso: d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
  of: s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1, 12); },
  today: () => D.iso(new Date()),
  add: (s, n) => { const d = D.of(s); d.setDate(d.getDate() + n); return D.iso(d); },
  dow: s => (D.of(s).getDay() + 6) % 7,               // Monday = 0
  monday: s => D.add(s, -D.dow(s)),
  month: s => s.slice(0, 7),
  addMonth: (m, n) => { const d = D.of(m + '-01'); d.setMonth(d.getMonth() + n); return D.iso(d).slice(0, 7); },
  daysIn: m => { const d = D.of(m + '-01'); return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); },
  diff: (a, b) => Math.round((D.of(b) - D.of(a)) / 864e5),
  valid: s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && D.iso(D.of(s)) === s,
  fmt: (s, o = { day: 'numeric', month: 'short' }) => D.of(s).toLocaleDateString('en-GB', o),
  long: s => D.fmt(s, { weekday: 'long', day: 'numeric', month: 'long' }),
  monthName: m => D.fmt(m + '-01', { month: 'long', year: 'numeric' })
};
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/* ---------- State ---------- */
const KEY = 'bloom.v1';
const blank = () => ({
  app: 'bloom', v: 1,
  profile: { name: '', word: '', theme: '', identity: '', dream: '', letter: '', start: '2027-01-01', end: '2027-12-31' },
  affirmations: [], dreamDay: [], goals: [], habits: [], log: {}, rest: [], tasks: [], classes: [],
  money: { until: '', tx: [], pots: [], gifts: [] },
  health: {}, bucket: [], journal: [], moments: [], board: [], proof: [], hard: [], months: {}, skin: [], due: [], added: [],
  settings: { mode: 'auto', tint: '', font: 'elegant', scene: 'petals', sky: true, phone: 'iphone', cur: '₹', glass: 250, waterGoal: 2,
    /* Everything a person can rename, hide or put in a different order. */
    names: {}, order: { pages: [], home: [] }, hidden: { pages: [], home: [] }, tabs: ['home', 'day', 'habits', 'goals'],
    areas: ['Career and studies', 'Health and beauty', 'Money', 'Love, faith and joy', 'Other'],
    trackers: [{ id: 'sleep', l: 'Sleep', u: 'hours', t: 'num' }, { id: 'km', l: 'Walked', u: 'km', t: 'num' }, { id: 'out', l: 'Takeaway or ordered meals', u: '', t: 'num' }, { id: 'energy', l: 'Energy', u: '', t: 'scale' }, { id: 'skin', l: 'Skin', u: '', t: 'scale' }, { id: 'weight', l: 'Weight', u: 'kg', t: 'num' }],
    journals: [{ id: 'daily', n: 'Reflection', q: ['What happened today?', 'What did I learn about myself?'] }, { id: 'gratitude', n: 'Gratitude', q: ['First', 'Second', 'Third'] }, { id: 'weekly', n: 'Weekly review', q: ['What went well?', 'What was hard, and what helped?', 'What are my three steps for next week?'] }, { id: 'monthly', n: 'Monthly review', q: ['What bloomed this month?', 'What do I want to do differently?', 'What am I proud of that nobody saw?', 'What is the one thing for next month?'] }, { id: 'us', n: 'Our check-in', q: ['My goal this month', 'Their goal this month', 'How we will help each other'] }],
    classes: true, outLimit: 2, lastBackup: '', classUntil: '', moveGoal: 0, healthSync: '' }
});

/* Fill gaps so old backups and hand-edited files never crash the app. */
function normalise(raw) {
  const b = blank(), isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const merge = (def, val) => {
    if (Array.isArray(def)) return Array.isArray(val) ? val.filter(x => x != null) : def;
    if (isObj(def)) { if (!isObj(val)) return def; const o = { ...val }; for (const k in def) o[k] = merge(def[k], val[k]); return o; }
    return val === undefined || val === null || typeof val !== typeof def ? def : val;
  };
  const s = merge(b, raw); if (raw && raw.settings && raw.settings.petals === false && raw.settings.scene === undefined) s.settings.scene = 'off'; delete s.settings.petals; delete s.settings.theme;
  const ids = l => l.forEach(x => { if (isObj(x) && !x.id) x.id = uid(); });
  [s.goals, s.habits, s.tasks, s.classes, s.bucket, s.journal, s.moments, s.board, s.proof, s.hard, s.affirmations, s.dreamDay, s.skin, s.due, s.money.tx, s.money.pots, s.money.gifts].forEach(ids);
  s.goals.forEach(g => {
    g.title = String(g.title || 'Untitled goal'); g.actions = Array.isArray(g.actions) ? g.actions : [];
    g.unlockBy = Array.isArray(g.unlockBy) ? g.unlockBy : []; ids(g.actions);
    g.actions.forEach(a => { if (a.type === 'count') { a.entries = Array.isArray(a.entries) ? a.entries : []; a.marks = Array.isArray(a.marks) ? a.marks : []; ids(a.entries); } });
  });
  s.habits.forEach(h => { h.days = Array.isArray(h.days) ? h.days : [0, 1, 2, 3, 4, 5, 6]; h.links = Array.isArray(h.links) ? h.links : []; });
  s.due = s.due.filter(x => D.valid(x.date));
  if (!D.valid(s.profile.start)) s.profile.start = b.profile.start;
  if (!D.valid(s.profile.end) || s.profile.end <= s.profile.start) s.profile.end = D.add(s.profile.start, 364);
  return s;
}

let S = null;
function loadState() {
  try { const t = localStorage.getItem(KEY); S = t ? normalise(JSON.parse(t)) : null; }
  catch (err) { console.error(err); S = null; if (localStorage.getItem(KEY)) localStorage.setItem(KEY + '.damaged', localStorage.getItem(KEY)); }
}
function saveState() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); if (typeof Cloud !== 'undefined') Cloud.touch(); return true; }
  catch (err) { toast('Your browser could not save that. Download a backup now from Settings.'); return false; }
}
/* Every change goes through commit: change, save, redraw. */
function commit(fn, msg, undo) {
  const before = undo ? JSON.stringify(S) : null;
  fn(S); const after = undo ? JSON.stringify(S) : null; saveState(); render();
  /* Undo takes back this one change and keeps anything that arrived since. */
  if (msg) toast(msg, before && (() => { S = normalise(merge3(JSON.parse(after), JSON.parse(before), S)); saveState(); render(); }));
}
const find = (list, id) => list.find(x => x.id === id);
const drop = (list, id) => { const i = list.findIndex(x => x.id === id); if (i >= 0) list.splice(i, 1); };

/* ---------- Merging two versions that both started from the same base ---------- */
function same(a, b) {
  if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
  for (const k in a) if (!same(a[k], b[k])) return false; for (const k in b) if (b[k] !== undefined && a[k] === undefined) return false; return true;
}
function merge3(b, m, t, key) {
  if (same(m, t)) return m; if (same(m, b)) return t; if (same(t, b)) return m;
  if (m === undefined) return t; if (t === undefined) return m;      // A change beats a deletion, so nothing written is lost.
  if (Array.isArray(m) && Array.isArray(t)) {
    const B = Array.isArray(b) ? b : [], all = [...m, ...t];
    if (all.every(x => x === null || typeof x !== 'object')) return [...m.filter(x => t.includes(x) || !B.includes(x)), ...t.filter(x => !m.includes(x) && !B.includes(x))];
    if (!all.every(x => x && x.id)) return m;
    const ids = l => l.map(x => x.id), order = (x, y) => { const X = ids(x), Y = ids(y); return same(X.filter(i => Y.includes(i)), Y.filter(i => X.includes(i))); };
    const lead = !order(t, B) && order(m, B) ? t : m, rest = ids(lead === t ? m : t), out = ids(lead); rest.forEach((id, i) => { if (!out.includes(id)) out.splice(i ? out.indexOf(rest[i - 1]) + 1 : 0, 0, id); });
    return out.map(id => merge3(find(B, id), find(m, id), find(t, id))).filter(x => x !== undefined);
  }
  if (m && t && typeof m === 'object' && typeof t === 'object' && !Array.isArray(m) && !Array.isArray(t)) { const o = {}, B = b && typeof b === 'object' ? b : {}; for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) { const v = merge3(B[k], m[k], t[k], k); if (v !== undefined) o[k] = v; } return o; }
  if (typeof m === 'number' && typeof t === 'number') { if (key === 'water') return b === undefined ? Math.max(m, t) : Math.max(0, Math.round((m + t - b) * 1000) / 1000); if (key === 'steps' || key === 'move') return Math.max(m, t); }
  return m;
}

/* ---------- Photos (IndexedDB, because they are too big for localStorage) ---------- */
const Photos = {
  url: {},
  db: () => new Promise((ok, no) => { const r = indexedDB.open('bloom-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }),
  async run(mode, fn) { const db = await Photos.db(); return new Promise((ok, no) => { const t = db.transaction('p', mode), r = fn(t.objectStore('p')); t.oncomplete = () => { db.close(); ok(r && r.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }); },
  async loadAll() { try { const keys = await Photos.run('readonly', s => s.getAllKeys()), vals = await Photos.run('readonly', s => s.getAll()); Photos.url = {}; keys.forEach((k, i) => Photos.url[k] = vals[i]); } catch (e) { console.warn('Photos unavailable', e); } },
  async put(id, data) { await Photos.run('readwrite', s => s.put(data, id)); Photos.url[id] = data; },
  async clear() { await Photos.run('readwrite', s => s.clear()); Photos.url = {}; },
  /* Shrink to at most 1200px so hundreds of photos fit. */
  async add(file) {
    const src = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = src; await img.decode();
      const k = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const id = uid(); await Photos.put(id, c.toDataURL('image/jpeg', .85)); return id;
    } finally { URL.revokeObjectURL(src); }
  }
};

/* ---------- Adding to a plan without replacing anything ---------- */
function applyAdd(d) {
  if (S.added.includes(d.id)) return false;
  (d.due || []).forEach(x => { if (!find(S.due, x.id)) S.due.push(x); });
  (d.actions || []).forEach(({ goalId, action }) => { const g = find(S.goals, goalId); if (g && !find(g.actions, action.id)) g.actions.push(action); });
  S.classes.forEach(c => { if (d.names && d.names[c.title]) c.title = d.names[c.title]; });
  if (d.auto) S.habits.forEach(h => { if (d.auto[h.id] && !h.auto) h.auto = d.auto[h.id]; });
  if (d.labels) { S.settings.trackers.forEach(x => { if (d.labels[x.id]) x.l = d.labels[x.id]; }); Object.assign(S.settings.names, d.names2); }
  /* Suggested dates only fill steps that have none yet. */
  S.goals.forEach(g => g.actions.forEach(a => { if (d.dates && d.dates[a.id] && !a.due && !a.done) a.due = d.dates[a.id]; }));
  if (d.classUntil && !S.settings.classUntil) S.settings.classUntil = d.classUntil;
  S.added.push(d.id); S = normalise(S); return true;
}
/* Read assignment tables copied from VTOP. The course row comes first, then one row per item. */
function readVtop(text) {
  const out = []; let c = null, last = null; const mon = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' };
  const iso = (d, m, y) => { const s = `${y}-${mon[m.toLowerCase()]}-${d}`; return D.valid(s) ? s : ''; };
  for (const line of text.split(/\r?\n/)) {
    const h = line.match(/\b([A-Z]{4}\d{3}[A-Z])\s+(.+?)\s+[A-Z]{2,4}\s+[A-Z]{2}\d{8,}/); if (h) { c = { code: h[1], name: h[2].trim() }; last = null; continue; }
    const r = c && line.match(/^\s*\d{1,3}\s+(.+?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d{2})-([A-Za-z]{3})-(\d{4})(.*)$/);
    if (r && iso(r[4], r[5], r[6])) { const title = r[1].replace(/\s+/g, ' ').replace(/ - (?=\d|[IVX]+$)/, ' ').trim(); last = { id: (c.code + '-' + title).toLowerCase().replace(/[^a-z0-9]+/g, '-'), course: c.code, name: c.name, title, kind: /quiz/i.test(title) ? 'quiz' : /project/i.test(title) ? 'project' : 'assignment', date: iso(r[4], r[5], r[6]), end: '', time: '', place: '', marks: num(r[2]), weight: num(r[3]), score: '', note: '', done: null, tentative: false }; out.push(last); }
    const u = last && (r ? r[7] : line).match(/(\d{2}) ([A-Za-z]{3}) (\d{4}) \d{1,2}:\d{2} ?[AP]M/i); if (u && !last.done) last.done = iso(u[1], u[2], u[3]) || null;
  }
  return out;
}

/* ---------- Derived numbers: nothing here is ever typed in by hand ---------- */
const Calc = {
  sums: {},
  /* Add up everything that feeds a counter: habits, planner tasks. */
  build() {
    S.goals.forEach(g => g.actions.forEach(a => { if (a.source === 'college') a.target = S.due.filter(Calc.submits).length; }));
    const t = Calc.sums = {}, add = (l, n) => { if (l && l.actionId) t[l.actionId] = (t[l.actionId] || 0) + n; };
    const hs = new Map(S.habits.map(h => [h.id, h]));
    for (const d in S.log) for (const id in S.log[d]) {
      const h = hs.get(id), v = S.log[d][id];
      if (h && (v === 1 || (v === 2 && h.tinyCounts))) h.links.forEach(l => add(l, num(l.amount) || 1));
    }
    S.tasks.forEach(k => { if (k.done && k.link) add(k.link, num(k.link.amount) || 1); });
  },
  earned: () => S.money.tx.filter(t => t.type === 'earned').reduce((a, t) => a + num(t.amount), 0),
  goodFoodWeeks() {
    const w = {}, now = D.monday(D.today());
    for (const d in S.health) { const o = S.health[d].out; if (o === undefined || o === '' || d < S.profile.start) continue; const m = D.monday(d); (w[m] = w[m] || { n: 0, s: 0 }).n++; w[m].s += num(o); }
    return Object.keys(w).filter(m => m < now && w[m].n >= 5 && w[m].s <= S.settings.outLimit).length;
  },
  value(a) {
    if (a.type !== 'count') return a.done ? 1 : 0;
    let v = num(a.start) + a.entries.reduce((s, x) => s + num(x.n), 0) + (Calc.sums[a.id] || 0);
    if (a.source === 'earned') v += Calc.earned();
    if (a.source === 'skin') v += new Set(S.skin.map(x => D.month(x.date))).size;
    if (a.source === 'college') v += S.due.filter(x => Calc.submits(x) && x.done).length;
    if (a.source === 'food') v += Calc.goodFoodWeeks();
    return Math.round(v * 100) / 100;
  },
  action(a) {
    if (a.type !== 'count') return a.done ? 1 : 0;
    const span = num(a.target) - num(a.start);
    if (a.source === 'college' && !span) return 0;
    return span === 0 ? 1 : clamp((Calc.value(a) - num(a.start)) / span);
  },
  goal(g) {
    if (g.result === 'yes') return 1;
    return g.actions.length ? g.actions.reduce((s, a) => s + Calc.action(a), 0) / g.actions.length : 0;
  },
  locked: g => g.unlockBy.length > 0 && g.unlockBy.some(id => find(S.goals, id)) && !g.unlockBy.some(id => (find(S.goals, id) || {}).result === 'yes'),
  active: () => S.goals.filter(g => g.status !== 'paused' && !Calc.locked(g)),
  overall() { const l = Calc.active(); return l.length ? l.reduce((s, g) => s + Calc.goal(g), 0) / l.length : 0; },
  /* The next checkpoint and the weekly pace that gets there from here. */
  pace(a) {
    if (a.type !== 'count') return null;
    const v = Calc.value(a), t = D.today(), from = t < S.profile.start ? S.profile.start : t;
    const next = [...a.marks, { n: a.target, date: a.due }].filter(m => m.date && num(m.n) > v && m.date >= from).sort((x, y) => x.date < y.date ? -1 : 1)[0];
    if (!next) return null;
    return { n: num(next.n), date: next.date, week: (num(next.n) - v) / Math.max(1, (D.diff(from, next.date) + 1) / 7) };
  },

  /* Habits */
  due: (h, d) => !h.paused && d >= (h.start || S.profile.start) && (!h.end || d <= h.end) && h.days.includes(D.dow(d)),
  got: (h, d) => (S.log[d] || {})[h.id] || 0,
  dueOn: d => S.habits.filter(h => Calc.due(h, d)).sort((a, b) => (a.kind === 'block') - (b.kind === 'block') || (a.time || '').localeCompare(b.time || '')),
  /* Past scheduled days, newest first. Rest days are left out, and so is today until it is ticked. */
  history(h, from) {
    const out = [], t = D.today(); let d = t; const lo = from && from > (h.start || S.profile.start) ? from : (h.start || S.profile.start);
    while (d >= lo) { if (Calc.due({ ...h, paused: false }, d)) { const g = Calc.got(h, d); if (g || (d !== t && !S.rest.includes(d))) out.push({ d, g }); } d = D.add(d, -1); }
    return out;
  },
  /* One miss never breaks a rhythm. Two in a row ends it. */
  rhythm(h) { let n = 0, miss = 0; for (const x of Calc.history(h)) { if (x.g) { n++; miss = 0; } else if (++miss >= 2) break; } return n; },
  comebacks() { let n = 0; S.habits.forEach(h => { const l = Calc.history(h).reverse(); let had = false, miss = false; l.forEach(x => { if (x.g) { if (had && miss) n++; had = true; miss = false; } else miss = true; }); }); return n; },
  rate(from, to, habits = S.habits) {
    let due = 0, got = 0; const t = D.today();
    for (let d = from < S.profile.start ? S.profile.start : from; d <= to && d <= t; d = D.add(d, 1)) {
      if (S.rest.includes(d)) continue;
      habits.forEach(h => { if (Calc.due({ ...h, paused: false }, d)) { const g = Calc.got(h, d); if (h.paused && !g) return; if (d === t && !g) return; due++; if (g) got++; } });
    }
    return due ? got / due : null;
  },
  /* Habits missed yesterday (or on the last scheduled day) that can be picked up today. */
  returning() {
    const t = D.today();
    return S.habits.filter(h => h.kind !== 'block' && Calc.due(h, t) && !Calc.got(h, t)).filter(h => { const l = Calc.history(h); return l.length && !l[0].g && l.some(x => x.g); });
  },
  tasks: (scope, date) => S.tasks.filter(t => t.scope === scope && t.date === date).sort((a, b) => (!!a.done - !!b.done) || (!!b.star - !!a.star) || (a.time || '99').localeCompare(b.time || '99')),
  steps: (from, to) => S.goals.filter(g => g.status !== 'paused' && !Calc.locked(g)).flatMap(g => g.actions.flatMap(a => {
    const o = []; if (a.due && a.due >= from && a.due <= to) o.push({ g, a, date: a.due });
    if (a.type === 'count') a.marks.forEach(m => { if (m.date !== a.due && m.date >= from && m.date <= to) o.push({ g, a, date: m.date, mark: num(m.n) }); });
    return o;
  }).concat(g.deadline && !g.result && g.deadline >= from && g.deadline <= to && !g.actions.some(a => a.due === g.deadline) ? [{ g, a: { id: '', type: 'goal', title: 'Deadline: ' + g.title }, date: g.deadline }] : [])).sort((x, y) => x.date < y.date ? -1 : 1),
  /* Has this dated item been reached? */
  reached: x => x.a.type === 'goal' ? x.g.result === 'yes' : x.a.type === 'count' ? Calc.value(x.a) >= (x.mark ?? num(x.a.target)) : !!x.a.done,
  /* College dates */
  submits: x => x.kind === 'assignment' || x.kind === 'project',
  info: x => x.kind === 'holiday' || x.kind === 'event',
  passed: x => !!x.done || (!Calc.submits(x) && Calc.last(x) < D.today()),
  classes(d) { const s = S.settings; return !s.classes || (s.classUntil && d > s.classUntil) || S.due.some(x => x.kind === 'holiday' && x.date <= d && Calc.last(x) >= d) ? [] : S.classes.filter(c => +c.dow === D.dow(d)); },
  last: x => D.valid(x.end) && x.end > x.date ? x.end : x.date,
  dueIn: (from, to) => S.due.filter(x => x.date <= to && Calc.last(x) >= from).sort(Calc.byDate),
  byDate: (a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.course || '').localeCompare(b.course || '') || a.title.localeCompare(b.title, 'en', { numeric: true }),
  overdue: () => S.due.filter(x => !Calc.passed(x) && Calc.last(x) < D.today()).sort(Calc.byDate),
  day(d) { const h = Calc.dueOn(d), k = Calc.tasks('day', d); return { total: h.length + k.length, done: h.filter(x => Calc.got(x, d)).length + k.filter(x => x.done).length }; },

  /* Money */
  money() {
    const sum = (ty, f = () => true) => S.money.tx.filter(t => t.type === ty && f(t)).reduce((a, t) => a + num(t.amount), 0);
    const left = sum('home') + sum('earned') - sum('spent') - sum('saved'), t = D.today(), mon = D.monday(t);
    const week = sum('spent', x => x.date >= mon && x.date <= t);
    let weekly = null; const until = S.money.until;
    if (D.valid(until) && until >= t) weekly = Math.max(0, left + week) / Math.max(1, Math.ceil((D.diff(mon, until) + 1) / 7));
    return { left, week, weekly, earned: sum('earned'), any: S.money.tx.length > 0 };
  },
  pot: p => S.money.tx.filter(t => t.type === 'saved' && t.potId === p.id).reduce((a, t) => a + num(t.amount), 0)
};
