import React from 'react';
import { icon } from './illustrations.jsx';
import { ib, btn, at, items } from './widgets.jsx';
import { openForm, toast, calm, petals, $, cur, openSheet } from './ui.jsx';
import {
  commit,
  find,
  uid,
  drop,
  S,
  Calc,
  D,
  num,
  DAYS,
  readVtop,
  clamp,
  saveState,
  Photos,
  replacePlanner,
  blank,
  KEY,
  applyAdd,
  normalise,
  loadState,
} from './store.js';
import {
  counterOpts,
  goalOpts,
  fromHome,
  arranged,
  tabs,
  NAV,
  brand,
  nav,
  ALL,
  pageName,
  isOff,
} from './views/navigation.jsx';
import { KINDS } from './views/rows.jsx';
import { SCENES } from './art.js';
import { syncGuide } from './Guide.jsx';
import { Sync } from './sync.js';
import { Water } from './water.js';
import { jType } from './views/Journal.jsx';
import { Cloud } from './cloud.js';
import { render } from './main.jsx';
import { TINTS } from './look.js';

/* What each button does. Every data-act in the HTML has an entry here. */

/* Generic add/edit/delete for simple lists. */
function editIn(arr, id, title, fields, map = (o) => o, note = 'Saved') {
  const x = arr().find((i) => i.id === id);
  openForm({
    title: x ? `Edit ${title}` : `Add ${title}`,
    fields: fields(x || {}),
    save: (o) =>
      commit(() => {
        if (x) Object.assign(find(arr(), id), map(o));
        else arr().push({ id: uid(), ...map(o) });
      }, note),
    del: x && (() => commit(() => drop(arr(), id), 'Deleted', true)),
  });
}
const splitLink = (v) => {
  const [goalId, actionId] = (v || '').split('/');
  return goalId && actionId ? { goalId, actionId } : null;
};
const linkVal = (l) => (l ? `${l.goalId}/${l.actionId}` : '');
const act = (g, a) => find(find(S.goals, g).actions, a);

const ACT = {
  /* Ticking */
  habit([id, d], el) {
    const r = el.getBoundingClientRect(),
      on = Calc.got({ id }, d);
    commit(() => {
      const l = (S.log[d] = S.log[d] || {});
      if (on) delete l[id];
      else l[id] = 1;
      if (!Object.keys(l).length) delete S.log[d];
    });
    if (!on) burst(r);
  },
  tiny([id, d], el) {
    const r = el.getBoundingClientRect();
    commit(() => {
      (S.log[d] = S.log[d] || {})[id] = 2;
    }, 'That counts. You kept your rhythm.');
    burst(r);
  },
  early() {
    toast('That day has not come yet.');
  },
  task([id], el) {
    const r = el.getBoundingClientRect(),
      t = find(S.tasks, id),
      on = !!t.done;
    commit(() => {
      t.done = on ? null : D.today();
    });
    if (!on) burst(r);
  },
  star([id]) {
    commit(() => {
      const t = find(S.tasks, id);
      t.star = !t.star;
    });
  },
  step([g, a], el) {
    const r = el.getBoundingClientRect(),
      x = act(g, a),
      on = !!x.done;
    commit(() => {
      x.done = on ? null : D.today();
    });
    if (!on) {
      burst(r);
      if (Calc.goal(find(S.goals, g)) >= 1) toast('Every action for this goal is complete.');
    }
  },
  bucket([id], el) {
    const r = el.getBoundingClientRect(),
      b = find(S.bucket, id),
      on = !!b.done;
    commit(
      () => {
        b.done = on ? null : D.today();
      },
      on ? '' : 'Lived. It is in your achievements now.',
    );
    if (!on) burst(r);
  },
  rest([d]) {
    const on = S.rest.includes(d);
    commit(
      () => {
        S.rest = on ? S.rest.filter((x) => x !== d) : [...S.rest, d];
      },
      on ? 'Rest day removed' : 'Rest day set. Nothing counts against you today.',
    );
  },

  /* Things to play with */
  shake(_, el) {
    if (calm()) return;
    el.classList.remove('shake');
    void el.getBoundingClientRect();
    el.classList.add('shake');
    setTimeout(() => el.classList.remove('shake'), 850);
    el.querySelectorAll('.fl').forEach((f, i) => {
      if (i % 2) return;
      const r = f.getBoundingClientRect();
      if (r.width) petals(r.left + r.width / 2, r.top + r.height / 2, 3, false, true);
    });
  },
  peek([id], el, e) {
    const p = el.closest('.pin');
    if (!p) return;
    const f = $('.pic', p),
      r = f.getBoundingClientRect(),
      on = p.classList.toggle('open');
    if (e && e.clientX) {
      f.style.setProperty('--x', e.clientX - r.left + 'px');
      f.style.setProperty('--y', e.clientY - r.top + 'px');
    }
    $('.face', p).setAttribute('aria-expanded', on);
    $(on ? '.inside a' : '.face', p).focus({ preventScroll: true });
  },

  /* Goals */
  newGoal() {
    ACT.editGoal([]);
  },
  editGoal([id]) {
    const g = id && find(S.goals, id),
      x = g || { area: S.settings.areas[0] || 'Other', unlockBy: [] };
    openForm({
      title: g ? 'Edit goal' : 'New goal',
      fields: [
        { k: 'title', l: 'Goal', v: x.title, req: 1, ph: 'What do you want?' },
        { k: 'short', l: 'Short name for your branch', v: x.short, ph: 'One or two words' },
        { k: 'why', l: 'Why it matters to you', t: 'area', rows: 2, v: x.why },
        [
          {
            k: 'area',
            l: 'Area',
            t: 'select',
            v: x.area,
            o: [...new Set([...S.settings.areas, x.area].filter(Boolean))].map((a) => [a, a]),
          },
          { k: 'deadline', l: 'Deadline', t: 'date', v: x.deadline },
        ],
        {
          k: 'result_text',
          l: 'The result you want',
          v: x.result_text,
          help: 'This is celebrated separately. Your progress bar only follows your actions.',
        },
        ...(S.goals.filter((o) => o.id !== id).length
          ? [
              {
                k: 'unlockBy',
                l: 'Keep locked until one of these is achieved (optional)',
                t: 'many',
                v: x.unlockBy,
                o: S.goals.filter((o) => o.id !== id).map((o) => [o.id, o.title]),
              },
            ]
          : []),
      ],
      save: (o) => {
        const nid = id || uid();
        commit(() => {
          if (g) Object.assign(find(S.goals, id), o);
          else S.goals.push({ id: nid, status: 'active', actions: [], unlockBy: [], ...o });
        }, 'Saved');
        if (!g) location.hash = 'goal/' + nid;
      },
      del:
        g &&
        (() => {
          location.hash = 'goals';
          commit(
            () => {
              drop(S.goals, id);
              S.goals.forEach((o) => (o.unlockBy = o.unlockBy.filter((u) => u !== id)));
              S.habits.forEach((h) => (h.links = h.links.filter((l) => l.goalId !== id)));
              S.tasks.forEach((t) => {
                if (t.goalId === id) t.goalId = '';
                if (t.link && t.link.goalId === id) t.link = null;
              });
              S.board.forEach((b) => {
                if (b.goalId === id) b.goalId = '';
              });
            },
            'Goal deleted',
            true,
          );
        }),
    });
  },
  pauseGoal([id]) {
    const g = find(S.goals, id),
      p = g.status === 'paused';
    commit(
      () => {
        g.status = p ? 'active' : 'paused';
      },
      p ? 'Welcome back to it' : 'Paused. Your progress is safe.',
    );
  },
  result([id, v]) {
    commit(
      () => {
        const g = find(S.goals, id);
        g.result = v || null;
        g.resultDate = v ? D.today() : null;
      },
      v === 'yes'
        ? 'You did it. Saved to your achievements.'
        : v === 'no'
          ? 'Closed gently. Your effort still counts.'
          : 'Reopened',
    );
    if (v === 'yes') petals(0, 0, 70, true);
  },
  addAction([g, type]) {
    ACT.editAction([g, '', type]);
  },
  editAction([g, id, type]) {
    const x = id ? act(g, id) : { type, start: 0 },
      count = x.type === 'count';
    const marks = (v) =>
      v
        .split('\n')
        .map((l) => l.match(/^\s*([\d.]+)\D+?(\d{4}-\d{2}-\d{2})\s*$/))
        .filter(Boolean)
        .filter((m) => D.valid(m[2]))
        .map((m) => ({ n: num(m[1]), date: m[2] }))
        .sort((a, b) => (a.date < b.date ? -1 : 1));
    openForm({
      title: (id ? 'Edit ' : 'Add a ') + (count ? 'counter' : 'step'),
      fields: [
        { k: 'title', l: count ? 'What are you counting?' : 'What will you do?', v: x.title, req: 1 },
        ...(count
          ? [
              [
                { k: 'start', l: 'Starting from', t: 'number', v: x.start ?? 0, req: 1 },
                { k: 'target', l: 'Target', t: 'number', v: x.target, req: 1 },
              ],
              { k: 'unit', l: 'Unit', v: x.unit, ph: 'problems, km, sessions' },
            ]
          : []),
        { k: 'due', l: count ? 'Reach the target by' : 'Do it by', t: 'date', v: x.due },
        ...(count
          ? [
              {
                k: 'marks',
                l: 'Checkpoints on the way (optional)',
                t: 'area',
                rows: 3,
                v: (x.marks || []).map((m) => `${m.n} by ${m.date}`).join('\n'),
                ph: '100 by 2027-03-31',
                help: 'One per line, written like: 100 by 2027-03-31',
              },
            ]
          : []),
      ],
      save: (o) =>
        commit(() => {
          if (count) o.marks = marks(o.marks);
          if (id) Object.assign(act(g, id), o);
          else
            find(S.goals, g).actions.push({
              id: uid(),
              type: x.type,
              ...(count ? { entries: [] } : { done: null }),
              ...o,
            });
        }, 'Saved'),
      del:
        id &&
        (() =>
          commit(
            () => {
              drop(find(S.goals, g).actions, id);
              S.habits.forEach((h) => (h.links = h.links.filter((l) => l.actionId !== id)));
              S.tasks.forEach((t) => {
                if (t.link && t.link.actionId === id) t.link = null;
              });
            },
            'Deleted',
            true,
          )),
    });
  },
  logCount([g, a]) {
    const x = act(g, a);
    openForm({
      title: x.title,
      intro: 'Linked habits and tasks are added automatically, so only log what is on top of those.',
      fields: [
        [
          { k: 'n', l: `How many${x.unit ? ' (' + x.unit + ')' : ''}?`, t: 'number', v: 1, req: 1 },
          { k: 'date', l: 'When', t: 'date', v: D.today(), req: 1 },
        ],
        { k: 'note', l: 'Note (optional)' },
      ],
      saveLabel: 'Add',
      save: (o) => {
        const was = Calc.action(x);
        commit(() => {
          x.entries.push({ id: uid(), ...o });
        }, 'Added');
        if (was < 1 && Calc.action(act(g, a)) >= 1) petals(innerWidth / 2, innerHeight / 2, 26);
      },
    });
  },
  delEntry([g, a, e]) {
    commit(() => drop(act(g, a).entries, e), 'Entry removed', true);
  },

  /* Habits */
  newHabit([goal]) {
    ACT.editHabit(['', goal]);
  },
  editHabit([id, goal]) {
    const h = id && find(S.habits, id),
      first = goal && find(S.goals, goal).actions.find((a) => a.type === 'count' && !a.source),
      x = h || {
        days: [0, 1, 2, 3, 4, 5, 6],
        links: first ? [{ goalId: goal, actionId: first.id }] : [],
        start: D.today() > S.profile.start ? D.today() : S.profile.start,
        tinyCounts: true,
      };
    openForm({
      title: h ? 'Edit habit' : 'New habit',
      fields: [
        { k: 'name', l: 'Habit', v: x.name, req: 1 },
        { k: 'tiny', l: 'Small version for hard days', v: x.tiny, ph: 'Something you can do in 5 minutes' },
        { k: 'days', l: 'Which days?', t: 'days', v: x.days },
        [
          {
            k: 'kind',
            l: 'Type',
            t: 'select',
            v: x.kind || 'daily',
            o: [
              ['daily', 'Daily habit'],
              ['block', 'Weekly block'],
            ],
          },
          { k: 'time', l: 'Time (optional)', t: 'time', v: x.time },
        ],
        { k: 'mins', l: 'Minutes (optional)', t: 'number', min: 0, v: x.mins },
        [
          { k: 'start', l: 'Starts', t: 'date', v: x.start, req: 1 },
          { k: 'end', l: 'Ends (optional)', t: 'date', v: x.end },
        ],
        {
          k: 'l1',
          l: 'Each time I do it, add to',
          t: 'select',
          v: linkVal(x.links[0]),
          o: counterOpts(),
          help: 'This is how a daily tick moves a long-term goal.',
        },
        { k: 'n1', l: 'How much each time', t: 'number', min: 0, v: (x.links[0] || {}).amount || 1 },
        { k: 'l2', l: 'And also to (optional)', t: 'select', v: linkVal(x.links[1]), o: counterOpts() },
        { k: 'tinyCounts', l: 'The small version also adds to the goal', t: 'check', v: x.tinyCounts },
        [
          {
            k: 'ak',
            l: 'Tick by itself when my phone shows',
            t: 'select',
            v: (x.auto || {}).k,
            o: [
              ['', 'Never'],
              ['km', 'Kilometres walked'],
              ['steps', 'Steps'],
              ['move', 'Move calories'],
            ],
          },
          { k: 'an', l: 'At least', t: 'number', min: 0, v: (x.auto || {}).min },
        ],
        ...(h ? [{ k: 'paused', l: 'Pause this habit', t: 'check', v: x.paused }] : []),
      ],
      save: (o) =>
        commit(() => {
          const { l1, n1, l2, ak, an, ...r } = o;
          r.auto = ak && an ? { k: ak, min: an } : null;
          if (!r.days.length) r.days = [0, 1, 2, 3, 4, 5, 6];
          r.links = [
            splitLink(l1) && { ...splitLink(l1), amount: n1 || 1 },
            splitLink(l2) && l2 !== l1 && { ...splitLink(l2), amount: (x.links[1] || {}).amount || 1 },
          ].filter(Boolean);
          if (h) Object.assign(find(S.habits, id), r);
          else S.habits.push({ id: uid(), ...r });
        }, 'Saved'),
      del:
        h &&
        (() =>
          commit(
            () => {
              drop(S.habits, id);
              for (const d in S.log) delete S.log[d][id];
            },
            'Habit deleted',
            true,
          )),
    });
  },

  /* Planner */
  newTask([scope, date]) {
    ACT.editTask(['', scope, date]);
  },
  editTask([id, scope, date]) {
    const t = id && find(S.tasks, id),
      x = t || { scope, date },
      sc = x.scope;
    openForm({
      title: t ? 'Edit' : { day: 'New task', week: 'New weekly step', month: 'New monthly goal' }[sc],
      fields: [
        { k: 'title', l: 'What?', v: x.title, req: 1 },
        ...(sc === 'day'
          ? [
              [
                { k: 'date', l: 'Day', t: 'date', v: x.date, req: 1 },
                { k: 'time', l: 'Time (optional)', t: 'time', v: x.time },
              ],
            ]
          : sc === 'week'
            ? [{ k: 'date', l: 'Any day in the week', t: 'date', v: x.date, req: 1 }]
            : [{ k: 'date', l: 'Month', t: 'month', v: x.date, req: 1 }]),
        {
          k: 'goalId',
          l: 'For which goal?',
          t: 'select',
          v: x.link ? x.link.goalId : x.goalId,
          o: goalOpts(),
        },
        {
          k: 'link',
          l: 'When done, add to',
          t: 'select',
          v: linkVal(x.link),
          o: counterOpts(),
          help: 'Pick a counter if finishing this should move a goal forward.',
        },
        { k: 'amount', l: 'How much', t: 'number', min: 0, v: (x.link || {}).amount || 1 },
        { k: 'star', l: 'This is a priority', t: 'check', v: x.star },
      ],
      save: (o) =>
        commit(() => {
          const { link: l, amount, ...r } = o;
          r.link = splitLink(l);
          if (r.link) {
            r.link.amount = amount || 1;
            r.goalId = r.link.goalId;
          }
          if (sc === 'week') r.date = D.monday(r.date);
          if (sc === 'month' && !/^\d{4}-\d{2}$/.test(r.date)) r.date = x.date;
          if (t) Object.assign(find(S.tasks, id), r);
          else S.tasks.push({ id: uid(), scope: sc, done: null, ...r });
        }, 'Saved'),
      del: t && (() => commit(() => drop(S.tasks, id), 'Deleted', true)),
    });
  },
  moveToday([id]) {
    commit(() => {
      find(S.tasks, id).date = D.today();
    }, 'Moved to today');
  },
  editMonth([m]) {
    const x = S.months[m] || {};
    openForm({
      title: D.monthName(m),
      fields: [
        { k: 'theme', l: 'Word or theme', v: x.theme },
        { k: 'focus', l: 'Main focus', t: 'area', rows: 2, v: x.focus },
      ],
      save: (o) =>
        commit(() => {
          S.months[m] = o;
        }, 'Saved'),
    });
  },
  editClass([id, dow]) {
    editIn(
      () => S.classes,
      id,
      'class',
      (x) => [
        { k: 'title', l: 'Class', v: x.title, req: 1 },
        { k: 'dow', l: 'Day', t: 'select', v: x.dow ?? dow, o: DAYS.map((d, i) => [i, d]) },
        [
          { k: 'start', l: 'Starts', t: 'time', v: x.start, req: 1 },
          { k: 'end', l: 'Ends', t: 'time', v: x.end, req: 1 },
        ],
        { k: 'place', l: 'Room (optional)', v: x.place },
      ],
      (o) => ({ ...o, dow: +o.dow }),
    );
  },
  toggleClasses() {
    commit(
      () => {
        S.settings.classes = !S.settings.classes;
      },
      S.settings.classes ? 'Classes hidden' : 'Classes shown',
    );
  },

  /* College */
  due([id], el) {
    const r = el.getBoundingClientRect(),
      x = find(S.due, id),
      on = !!x.done;
    commit(() => {
      x.done = on ? null : D.today();
    });
    if (!on) burst(r);
  },
  editDue([id, kind]) {
    editIn(
      () => S.due,
      id,
      kind || 'college date',
      (x) => [
        { k: 'title', l: 'What is it?', v: x.title, req: 1, ph: 'CAT 1, Quiz 2, Assessment 3' },
        [
          { k: 'kind', l: 'Type', t: 'select', v: x.kind || kind || 'assignment', o: Object.entries(KINDS) },
          { k: 'course', l: 'Course code (optional)', v: x.course },
        ],
        { k: 'name', l: 'Course name (optional)', v: x.name },
        [
          { k: 'date', l: 'Date', t: 'date', v: x.date, req: 1 },
          { k: 'end', l: 'Last day, if several', t: 'date', v: x.end },
        ],
        [
          { k: 'time', l: 'Time (optional)', t: 'time', v: x.time },
          { k: 'place', l: 'Place (optional)', v: x.place },
        ],
        [
          { k: 'marks', l: 'Out of (optional)', t: 'number', min: 0, v: x.marks },
          { k: 'score', l: 'Marks I got', t: 'number', min: 0, v: x.score },
        ],
        {
          k: 'note',
          l: 'Note (optional)',
          t: 'area',
          rows: 2,
          v: x.note,
          help: x.note ? '' : 'Syllabus, topics or a link.',
        },
        { k: 'weight', l: 'Assessment weight (%)', t: 'number', min: 0, v: x.weight },
        { k: 'tentative', l: 'This date is not confirmed yet', t: 'check', v: x.tentative },
      ],
      (o) => ({ ...o, course: o.course.toUpperCase() }),
    );
  },
  vtop() {
    openForm({
      title: 'Paste from VTOP',
      intro:
        'On VTOP, open the assignment page for a course. Select everything from the course row to the last assignment, copy it, and paste it here. You can paste several courses at once.',
      fields: [
        {
          k: 'text',
          l: 'Copied text',
          t: 'area',
          rows: 9,
          req: 1,
          help: 'Pasting a course again updates any dates that changed and keeps your ticks.',
        },
      ],
      saveLabel: 'Add dates',
      save: (o) => {
        const l = readVtop(o.text);
        if (!l.length)
          return toast('No dates were found. Include the row with the course code, then the assignments.');
        let a = 0,
          u = 0;
        const same = l.filter((x) => {
          const y = find(S.due, x.id);
          return y && y.date === x.date && !(x.done && !y.done);
        }).length;
        commit(
          () =>
            l.forEach((x) => {
              const y = find(S.due, x.id);
              if (!y) {
                S.due.push(x);
                a++;
              } else {
                if (y.date !== x.date || (x.done && !y.done)) u++;
                y.date = x.date;
                y.marks = x.marks;
                y.weight = x.weight;
                if (x.done && !y.done) y.done = x.done;
              }
            }),
          () =>
            [a && `${a} added`, u && `${u} updated`, same && `${same} already up to date`]
              .filter(Boolean)
              .join(', ') + '.',
          true,
        );
      },
    });
  },

  /* Vision */
  editText([k]) {
    const T = {
      identity: ['Who I am becoming', 5],
      dream: ['My dream life', 8],
      letter: ['A letter from my future self', 16],
    }[k];
    openForm({
      title: T[0],
      fields: [{ k: 'v', l: 'Your words', t: 'area', rows: T[1], v: S.profile[k] }],
      save: (o) =>
        commit(() => {
          S.profile[k] = o.v;
        }, 'Saved'),
    });
  },
  editAff([id]) {
    editIn(
      () => S.affirmations,
      id,
      'affirmation',
      (x) => [{ k: 'text', l: 'Affirmation', t: 'area', rows: 2, v: x.text, req: 1 }],
    );
  },
  editMoment([id]) {
    editIn(
      () => S.dreamDay,
      id,
      'moment',
      (x) => [
        { k: 'time', l: 'Time of day', v: x.time, req: 1, ph: '7:00 or Evening' },
        { k: 'text', l: 'What is happening?', t: 'area', rows: 3, v: x.text, req: 1 },
      ],
    );
  },
  newPin([q]) {
    ACT.editPin(['', q]);
  },
  editPin([id, q]) {
    const b = id && find(S.board, id),
      x = b || { quote: q === 'quote', art: 'bloom' },
      i = S.board.findIndex((y) => y.id === id);
    openForm({
      title: b ? 'Edit this card' : x.quote ? 'Add a quote' : 'Add a picture',
      fields: [
        {
          k: 'title',
          l: x.quote ? 'Quote' : 'Title',
          t: x.quote ? 'area' : 'text',
          rows: 3,
          v: x.title,
          req: 1,
        },
        ...(x.quote
          ? []
          : [
              { k: 'text', l: 'Caption (optional)', v: x.text },
              {
                k: 'photo',
                l: 'Your own photo',
                t: 'photo',
                v: x.photo,
                help: 'Leave this empty to use a drawing instead.',
              },
              {
                k: 'art',
                l: 'Drawing',
                t: 'select',
                v: x.art,
                o: Object.entries(SCENES).map(([k, s]) => [k, s.name]),
              },
              { k: 'goalId', l: 'Open this goal when tapped', t: 'select', v: x.goalId, o: goalOpts() },
            ]),
        {
          k: 'pos',
          l: 'Position on the board',
          t: 'number',
          min: 1,
          v: b ? i + 1 : S.board.length + 1,
          req: 1,
        },
      ],
      save: (o) =>
        commit(() => {
          const { pos, ...r } = o,
            item = b ? Object.assign(S.board.splice(i, 1)[0], r) : { id: uid(), quote: !!x.quote, ...r };
          S.board.splice(clamp(Math.round(pos) - 1, 0, S.board.length), 0, item);
        }, 'Saved'),
      del: b && (() => commit(() => drop(S.board, id), 'Removed from your board', true)),
    });
  },

  /* Money */
  newTx([type, pot]) {
    ACT.editTx(['', type, pot]);
  },
  editTx([id, type, pot]) {
    const x = (id && find(S.money.tx, id)) || { type, date: D.today(), potId: pot },
      ty = x.type;
    openForm({
      title: id
        ? 'Edit entry'
        : { home: fromHome(), earned: 'You earned money', spent: 'Log spending', saved: 'Add to savings' }[
            ty
          ],
      fields: [
        [
          { k: 'amount', l: 'Amount, ' + cur(), t: 'number', min: 0, v: x.amount, req: 1 },
          { k: 'date', l: 'Date', t: 'date', v: x.date, req: 1 },
        ],
        {
          k: 'note',
          l: 'Note (optional)',
          v: x.note,
          ph: {
            home: 'For this month',
            earned: 'Landing page for a client',
            spent: 'Dinner with friends',
            saved: '',
          }[ty],
        },
        ...(ty === 'saved'
          ? [
              {
                k: 'potId',
                l: 'Saving for',
                t: 'select',
                v: x.potId,
                o: S.money.pots.map((p) => [p.id, p.name]),
              },
            ]
          : []),
        ...(ty === 'home' ? [{ k: 'until', l: 'It needs to last until', t: 'date', v: S.money.until }] : []),
      ],
      save: (o) =>
        commit(
          () => {
            const { until, ...r } = o;
            if (until) S.money.until = until;
            if (id) Object.assign(find(S.money.tx, id), r);
            else S.money.tx.push({ id: uid(), type: ty, ...r });
          },
          ty === 'earned' && !id ? 'You earned that yourself.' : 'Saved',
        ),
      del: id && (() => commit(() => drop(S.money.tx, id), 'Deleted', true)),
    });
  },
  moneyUntil() {
    openForm({
      title: 'How long does it need to last?',
      fields: [{ k: 'd', l: 'Until', t: 'date', v: S.money.until, req: 1 }],
      save: (o) =>
        commit(() => {
          S.money.until = o.d;
        }, 'Saved'),
    });
  },
  editPot([id]) {
    editIn(
      () => S.money.pots,
      id,
      'savings goal',
      (x) => [
        { k: 'name', l: 'Saving for', v: x.name, req: 1 },
        { k: 'target', l: 'Price, ' + cur() + ' (optional)', t: 'number', min: 0, v: x.target },
        { k: 'note', l: 'Note (optional)', v: x.note },
      ],
    );
  },
  editGift([id]) {
    editIn(
      () => S.money.gifts,
      id,
      'gift',
      (x) => [
        { k: 'person', l: 'Who for?', v: x.person, req: 1 },
        { k: 'idea', l: 'Things they mentioned', t: 'area', rows: 3, v: x.idea },
        { k: 'price', l: 'Price, ' + cur() + ' (optional)', t: 'number', min: 0, v: x.price },
        { k: 'given', l: 'Given', t: 'check', v: x.given },
      ],
    );
  },

  /* Health */
  hScale([k, n, d]) {
    commit(() => {
      const h = (S.health[d] = S.health[d] || {});
      if (h[k] === +n) delete h[k];
      else h[k] = +n;
    });
  },
  syncNow() {
    Sync.now().catch((e) => {
      console.warn(e);
      toast('The sync did not work. Try again.');
    });
  },
  syncHelp() {
    openSheet(syncGuide());
  },
  moveGoal() {
    openForm({
      title: 'Your Move goal',
      intro:
        'Use the same number as in the Fitness app. Your phone does not share it, so it is set here once.',
      fields: [{ k: 'g', l: 'Calories a day', t: 'number', min: 0, v: S.settings.moveGoal || '', req: 1 }],
      save: (o) =>
        commit(() => {
          S.settings.moveGoal = o.g;
        }, 'Saved'),
    });
  },
  water([d, n]) {
    Water.change(d, Water.ml(d) + +n);
  },
  waterTo([d, n]) {
    const g = Water.glass();
    Water.change(d, (Math.floor(Water.ml(d) / g) === +n ? n - 1 : +n) * g);
  },
  waterEdit([d]) {
    openForm({
      title: 'Water',
      fields: [
        { k: 'ml', l: `Drunk on ${D.fmt(d)}, ml`, t: 'number', min: 0, v: Water.ml(d) },
        [
          { k: 'goal', l: 'Daily goal, litres', t: 'number', min: 0.25, v: Water.goal() / 1000, req: 1 },
          { k: 'glass', l: 'My glass holds, ml', t: 'number', min: 50, v: Water.glass(), req: 1 },
        ],
      ],
      save: (o) =>
        commit(() => {
          Water.set(d, num(o.ml));
          S.settings.waterGoal = o.goal;
          S.settings.glass = o.glass;
        }, 'Saved'),
    });
  },
  addSkin() {
    openForm({
      title: 'Add a skin photo',
      fields: [
        { k: 'photo', l: 'Photo', t: 'photo', req: 1 },
        { k: 'date', l: 'Date', t: 'date', v: D.today(), req: 1 },
      ],
      save: (o) =>
        commit(() => {
          S.skin.push({ id: uid(), ...o });
        }, 'Added to your skin diary'),
    });
  },
  delSkin([id]) {
    commit(() => drop(S.skin, id), 'Photo removed', true);
  },

  /* Bucket, journal, achievements */
  editBucket([id]) {
    editIn(
      () => S.bucket,
      id,
      'dream',
      (x) => [
        { k: 'title', l: 'Dream', v: x.title, req: 1 },
        {
          k: 'when',
          l: 'When',
          t: 'select',
          v: x.when || 'year',
          o: [
            ['year', 'This year'],
            ['someday', 'Someday'],
          ],
        },
        { k: 'note', l: 'Note or memory', t: 'area', rows: 2, v: x.note },
        { k: 'photo', l: 'Photo', t: 'photo', v: x.photo },
      ],
    );
  },
  newEntry([type]) {
    ACT.editEntry(['', type]);
  },
  editEntry([id, type]) {
    const x = id ? find(S.journal, id) : { type: jType(type).id, date: D.today(), f: {} },
      T = jType(x.type),
      Q = x.q || T.q;
    openForm({
      title: T.n,
      fields: [
        { k: 'date', l: 'Date', t: 'date', v: x.date, req: 1 },
        ...Q.map((q, i) => ({
          k: 'abcdefghij'[i],
          l: q,
          t: x.type === 'gratitude' ? 'text' : 'area',
          rows: 3,
          v: (x.f || {})['abcdefghij'[i]],
        })),
      ],
      save: (o) => {
        const { date, ...f } = o;
        if (!Object.values(f).some(Boolean)) return toast('Nothing was written, so nothing was saved.');
        commit(() => {
          if (id) Object.assign(find(S.journal, id), { date, f });
          else S.journal.push({ id: uid(), type: x.type, date, f, q: [...Q] });
        }, 'Saved');
      },
      del: id && (() => commit(() => drop(S.journal, id), 'Entry deleted', true)),
    });
  },
  monthPhoto([month]) {
    openForm({
      title: 'Monthly memory',
      fields: [
        { k: 'title', l: 'Caption', req: 1 },
        {
          k: 'date',
          t: 'date',
          l: 'Date',
          req: 1,
          v: D.month(D.today()) === month ? D.today() : month + '-01',
        },
        { k: 'photo', t: 'photo', l: 'Photo', req: 1 },
      ],
      save: (o) => commit(() => S.moments.push({ ...o, id: uid() }), 'Saved memory', true),
    });
  },
  editWin([id]) {
    editIn(
      () => S.moments,
      id,
      'moment',
      (x) => [
        { k: 'title', l: 'What happened?', v: x.title, req: 1 },
        { k: 'date', l: 'Date', t: 'date', v: x.date || D.today(), req: 1 },
        { k: 'note', l: 'How did it feel?', t: 'area', rows: 3, v: x.note },
        { k: 'photo', l: 'Photo', t: 'photo', v: x.photo },
      ],
    );
  },
  editProof([id]) {
    editIn(
      () => S.proof,
      id,
      'proof',
      (x) => [{ k: 'text', l: 'Something you have already done', t: 'area', rows: 2, v: x.text, req: 1 }],
    );
  },
  editHard([id]) {
    editIn(
      () => S.hard,
      id,
      'step',
      (x) => [
        { k: 'title', l: 'Title', v: x.title, req: 1 },
        { k: 'text', l: 'What to tell yourself', t: 'area', rows: 3, v: x.text },
        { k: 'url', l: 'Link (optional)', v: x.url, ph: 'A playlist, or tel: and a number' },
        {
          k: 'kind',
          l: 'Also show',
          t: 'select',
          v: x.kind,
          o: [
            ['', 'Nothing else'],
            ['proof', 'What is already true'],
            ['tiny', 'Small versions of today'],
          ],
        },
      ],
    );
  },
  hardList() {
    openSheet(
      <>
        <h2 style={{ marginBottom: '12px' }}>Your hard day steps</h2>
        <div className="list">
          {items(
            S.hard.map((h) => (
              <>
                <div className="item">
                  <span className="grow t">{h.title}</span>
                  {ib('edit', 'Edit ' + h.title, 'editHard', h.id)}
                </div>
              </>
            )),
          )}
        </div>
        <div style={{ marginTop: '14px' }}>
          {btn(
            <>
              {icon('plus')}
              {'Add a step'}
            </>,
            'editHard',
            'ghost',
          )}
        </div>
      </>,
    );
  },

  /* Settings */
  scene([k]) {
    commit(() => {
      S.settings.scene = k;
    });
  },
  sky([k]) {
    commit(() => {
      S.settings.sky = k === 'on';
    });
  },
  tint([k]) {
    commit(() => {
      S.settings.tint = k || '';
      S.settings.seasons = false;
    });
  },
  font([k]) {
    commit(() => {
      S.settings.font = k;
    });
  },

  /* Account and app */
  account([mode]) {
    Cloud.form(mode);
  },
  async syncCloud() {
    await Cloud.sync();
    toast(Cloud.SAY[Cloud.state] + '.');
  },
  logout() {
    Cloud.logout();
  },
  leave() {
    Cloud.leave();
  },
  newPassword() {
    Cloud.password();
  },
  async install() {
    if (installer) {
      installer.prompt();
      await installer.userChoice;
      installer = null;
      return;
    }
    const step = (l) => (
        <>
          <ol style={{ paddingLeft: '22px', display: 'grid', gap: '8px', margin: '8px 0 22px' }}>
            {items(
              l.map((x) => (
                <>
                  <li>{x}</li>
                </>
              )),
            )}
          </ol>
        </>
      ),
      local = !location.protocol.startsWith('http');
    openSheet(
      <>
        <h2 style={{ marginBottom: '10px' }}>Put Bloom on your phone</h2>
        {local ? (
          <>
            <p className="soft" style={{ marginBottom: '18px' }}>
              This copy is a file on your computer. Put Bloom online first, then open its web address on your
              phone.
            </p>
          </>
        ) : (
          ''
        )}
        <h3>iPhone</h3>
        {step([
          <>
            Open the web address in <b>Safari</b>.
          </>,
          <>
            Tap <b>Share</b>, then <b>Add to Home Screen</b>.
          </>,
          'Open Bloom from its new icon and log in there.',
        ])}
        <h3>Android</h3>
        {step([
          <>
            Open the web address in <b>Chrome</b>.
          </>,
          <>
            Tap the <b>three dots</b>, then <b>Install app</b> or <b>Add to Home screen</b>.
          </>,
          'Open Bloom from its new icon and log in.',
        ])}
        <h3>Computer</h3>
        {step([
          <>
            In Chrome or Edge, click the <b>install</b> icon in the address bar.
          </>,
        ])}
      </>,
    );
  },

  /* Making it yours */
  editPages() {
    openSheet(arrangeSheet('pages'));
  },
  editHome() {
    openSheet(arrangeSheet('home'));
  },
  mv([kind, k, d]) {
    const l = arranged(kind),
      i = l.indexOf(k),
      j = i + +d;
    if (j < 0 || j >= l.length) return;
    [l[i], l[j]] = [l[j], l[i]];
    commit(() => {
      S.settings.order[kind] = l;
    });
    resheet(kind, 'mv', [kind, k, d]);
  },
  hide([kind, k]) {
    commit(() => {
      const h = S.settings.hidden;
      h[kind] = h[kind].includes(k) ? h[kind].filter((x) => x !== k) : [...h[kind], k];
    });
    resheet(kind, 'hide', [kind, k]);
  },
  tab([k]) {
    const l = tabs();
    if (!l.includes(k) && l.length >= 4) return toast('The phone bar holds four. Take one out first.');
    if (l.includes(k) && l.length === 1) return toast('Keep at least one page in the bar.');
    commit(() => {
      S.settings.tabs = l.includes(k) ? l.filter((x) => x !== k) : [...l, k];
      S.settings.hidden.pages = S.settings.hidden.pages.filter((x) => x !== k);
    });
    resheet('pages', 'tab', [k]);
  },
  rename([k]) {
    openForm({
      title: 'Rename this page',
      fields: [
        {
          k: 'n',
          l: 'Name',
          v: S.settings.names[k] || NAV.find((n) => n[0] === k)[1],
          help: 'Leave it empty to go back to the original name.',
        },
      ],
      save: (o) => {
        commit(() => {
          if (o.n) S.settings.names[k] = o.n;
          else delete S.settings.names[k];
        }, 'Saved');
        ACT.editPages();
      },
    });
  },
  editTrackers() {
    openSheet(
      <>
        <h2 style={{ marginBottom: '6px' }}>What you track</h2>
        <p className="soft" style={{ marginBottom: '12px' }}>
          Hidden ones keep their past numbers.
        </p>
        <div className="list">
          {items(
            S.settings.trackers.map((x) => (
              <>
                <div className={`item ${x.off ? 'is-off' : ''}`}>
                  <span className="grow t">
                    {x.l}
                    <span className="s">
                      {x.t === 'scale' ? 'Scale of 1 to 5' : x.u || 'Number'}
                      {x.off ? ', hidden' : ''}
                    </span>
                  </span>
                  {ib('edit', 'Edit ' + x.l, 'editTracker', x.id)}
                </div>
              </>
            )),
          )}
        </div>
        <div className="acts" style={{ marginTop: '14px' }}>
          {btn(
            <>
              {icon('plus')}
              {'Add something'}
            </>,
            'editTracker',
          )}
          {btn('Photo diary', 'editDiary', 'ghost')}
        </div>
      </>,
    );
  },
  editTracker([id]) {
    editIn(
      () => S.settings.trackers,
      id,
      'tracker',
      (x) => [
        { k: 'l', l: 'Name', v: x.l, req: 1, ph: 'Protein, Mood, Push-ups' },
        [
          {
            k: 't',
            l: 'Type',
            t: 'select',
            v: x.t || 'num',
            o: [
              ['num', 'A number'],
              ['scale', 'Scale of 1 to 5'],
            ],
          },
          { k: 'u', l: 'Unit (optional)', v: x.u, ph: 'grams, minutes' },
        ],
        { k: 'off', l: 'Hide this', t: 'check', v: x.off },
        ...(x.id === 'out'
          ? [
              {
                k: 'lim',
                l: 'How many a week are you happy with?',
                t: 'number',
                min: 0,
                v: S.settings.outLimit,
              },
            ]
          : []),
      ],
      (o) => {
        const { lim, ...r } = o;
        if (lim !== undefined) S.settings.outLimit = num(lim);
        return r;
      },
    );
  },
  editDiary() {
    openForm({
      title: 'Photo diary',
      fields: [
        { k: 'n', l: 'Name', v: S.settings.names.diary || 'Photo diary' },
        { k: 'on', l: 'Show it on the Health page', t: 'check', v: !S.settings.names.diaryOff },
      ],
      save: (o) =>
        commit(() => {
          S.settings.names.diary = o.n;
          if (o.on) delete S.settings.names.diaryOff;
          else S.settings.names.diaryOff = '1';
        }, 'Saved'),
    });
  },
  editJournals() {
    openSheet(
      <>
        <h2 style={{ marginBottom: '12px' }}>Your journal pages</h2>
        <div className="list">
          {items(
            S.settings.journals.map((x) => (
              <>
                <div className="item">
                  <span className="grow t">
                    {x.n}
                    <span className="s">{x.q.join(' ')}</span>
                  </span>
                  {ib('edit', 'Edit ' + x.n, 'editJournal', x.id)}
                </div>
              </>
            )),
          )}
        </div>
        <div style={{ marginTop: '14px' }}>
          {btn(
            <>
              {icon('plus')}
              {'Add a page'}
            </>,
            'editJournal',
          )}
        </div>
      </>,
    );
  },
  editJournal([id]) {
    editIn(
      () => S.settings.journals,
      id,
      'journal page',
      (x) => [
        { k: 'n', l: 'Name', v: x.n, req: 1 },
        {
          k: 'q',
          l: 'Questions, one on each line',
          t: 'area',
          rows: 5,
          v: (x.q || []).join('\n'),
          req: 1,
          help: 'Up to ten. Entries you already wrote keep their own questions.',
        },
      ],
      (o) => {
        const old = id && find(S.settings.journals, id);
        if (old)
          S.journal.forEach((j) => {
            if (j.type === id && !j.q) j.q = [...old.q];
          });
        return {
          n: o.n,
          q: o.q
            .split('\n')
            .map((x) => x.trim())
            .filter(Boolean)
            .slice(0, 10),
        };
      },
    );
  },
  editAreas() {
    openForm({
      title: 'Goal areas',
      fields: [
        {
          k: 'a',
          l: 'One on each line',
          t: 'area',
          rows: 6,
          v: S.settings.areas.join('\n'),
          req: 1,
          help: 'Change a line to rename that area everywhere.',
        },
      ],
      save: (o) =>
        commit(() => {
          const was = S.settings.areas,
            now = [
              ...new Set(
                o.a
                  .split('\n')
                  .map((x) => x.trim())
                  .filter(Boolean),
              ),
            ];
          if (now.length === was.length)
            S.goals.forEach((g) => {
              const i = was.indexOf(g.area);
              if (i >= 0) g.area = now[i];
            });
          S.settings.areas = now;
        }, 'Saved'),
    });
  },
  editMoney() {
    openForm({
      title: 'Money',
      fields: [
        { k: 'c', l: 'Currency symbol', v: cur(), req: 1, ph: '₹, $, €, £' },
        {
          k: 'h',
          l: 'Name for money you are given',
          v: fromHome(),
          ph: 'Money from home, Allowance, Salary',
        },
      ],
      save: (o) =>
        commit(() => {
          const was = cur();
          S.settings.cur = o.c.slice(0, 4);
          S.settings.names.txhome = o.h;
          S.goals.forEach((g) =>
            g.actions.forEach((a) => {
              if (a.unit === was) a.unit = S.settings.cur;
            }),
          );
        }, 'Saved'),
    });
  },
  editPhone() {
    openForm({
      title: 'My phone',
      fields: [
        {
          k: 'p',
          l: 'I use',
          t: 'select',
          v: S.settings.phone,
          o: [
            ['iphone', 'iPhone'],
            ['android', 'Android'],
          ],
          help: 'This changes how steps get into your planner.',
        },
      ],
      save: (o) =>
        commit(() => {
          S.settings.phone = o.p;
        }, 'Saved'),
    });
  },
  mode([k]) {
    commit(() => {
      S.settings.mode = k;
    });
  },
  editProfile() {
    const p = S.profile;
    openForm({
      title: 'You and your year',
      fields: [
        { k: 'name', l: 'Name', v: p.name },
        [
          { k: 'word', l: 'Word of the year', v: p.word },
          { k: 'theme', l: 'Theme', v: p.theme },
        ],
        [
          { k: 'start', l: 'Year starts', t: 'date', v: p.start, req: 1 },
          { k: 'end', l: 'Year ends', t: 'date', v: p.end, req: 1 },
        ],
        { k: 'brand', l: 'Name of your planner', v: brand(), help: 'Shown at the top of the menu.' },
        { k: 'cu', l: 'Show my classes until (optional)', t: 'date', v: S.settings.classUntil },
      ],
      save: (o) => {
        if (o.end <= o.start) return toast('The year has to end after it starts, so nothing was changed.');
        commit(() => {
          const { brand: b, cu, ...r } = o;
          S.settings.classUntil = cu;
          Object.assign(S.profile, r);
          S.settings.names.brand = b;
        }, 'Saved');
      },
    });
  },
  async backup() {
    S.settings.lastBackup = D.today();
    saveState();
    const used = JSON.stringify(S),
      photos = Object.fromEntries(Object.entries(Photos.url).filter(([k]) => used.includes(k)));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...S, photos })], { type: 'application/json' }));
    a.download = `bloom-backup-${D.today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
    render();
    toast('Backup downloaded. Keep it somewhere private.');
  },
  restore() {
    const i = $('#file');
    i.value = '';
    i.onchange = () => i.files[0] && importFile(i.files[0]);
    i.click();
  },
  fresh() {
    const android = /android/i.test(navigator.userAgent),
      y = D.today() > '2027-01-01' ? D.today() : '2027-01-01',
      hideable = NAV.filter((n) => n[0] !== 'home' && n[0] !== 'settings');
    openForm({
      title: 'Make it yours',
      intro: 'You can change all of this later in Settings.',
      fields: [
        { k: 'name', l: 'What should I call you?' },
        { k: 'word', l: 'Your word for the year (optional)' },
        [
          { k: 'start', l: 'Your year starts', t: 'date', v: y, req: 1 },
          {
            k: 'phone',
            l: 'Your phone',
            t: 'select',
            v: android ? 'android' : 'iphone',
            o: [
              ['iphone', 'iPhone'],
              ['android', 'Android'],
            ],
          },
        ],
        [
          { k: 'tint', l: 'Colour', t: 'select', v: '', o: TINTS },
          {
            k: 'scene',
            l: 'What drifts past',
            t: 'select',
            v: 'petals',
            o: [
              ['petals', 'Petals'],
              ['leaves', 'Leaves'],
              ['stars', 'Stars'],
              ['snow', 'Snow'],
              ['bubbles', 'Bubbles'],
              ['off', 'Nothing'],
            ],
          },
        ],
        { k: 'pages', l: 'Pages you want', t: 'many', v: hideable.map((n) => n[0]), o: hideable },
      ],
      saveLabel: 'Begin',
      save: (o) => {
        replacePlanner(blank());
        Object.assign(S.profile, {
          name: o.name,
          word: o.word,
          start: o.start,
          end: D.add(
            D.iso(
              new Date(
                D.of(o.start).getFullYear() + 1,
                D.of(o.start).getMonth(),
                D.of(o.start).getDate(),
                12,
              ),
            ),
            -1,
          ),
        });
        Object.assign(S.settings, { phone: o.phone, tint: o.tint, scene: o.scene });
        S.settings.hidden.pages = hideable.map((n) => n[0]).filter((k) => !o.pages.includes(k));
        saveState();
        location.hash = 'home';
        render(true);
      },
    });
  },
  wipe() {
    openForm({
      title: 'Delete everything?',
      intro:
        'This removes all your data and photos from this browser. It cannot be undone unless you have a backup.',
      fields: [{ k: 'ok', l: 'Type DELETE to confirm', req: 1 }],
      saveLabel: 'Delete it all',
      save: async (o) => {
        if (o.ok.toUpperCase() !== 'DELETE') return toast('Nothing was deleted.');
        localStorage.removeItem(KEY);
        localStorage.removeItem('bloom.reminders');
        localStorage.removeItem('bloom.notified');
        await Photos.clear().catch(() => {});
        replacePlanner(null);
        location.hash = '';
        render(true);
      },
    });
  },
  more() {
    openSheet(
      <>
        <h2 style={{ marginBottom: '16px' }}>Everything</h2>
        <nav className="more-grid" aria-label="All pages">
          {items(
            [...nav(), ['hard', 'Hard day']].map(([k, n]) => (
              <>
                <a href={`#${k}`}>
                  {icon(k === 'hard' ? 'heart' : k)}
                  {n}
                </a>
              </>
            )),
          )}
        </nav>
      </>,
    );
  },
};
let installer = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installer = e;
});
/* Redraw the open list and stay on the same button. */
const resheet = (kind, act, a) => {
  $('#dlg').close();
  openSheet(arrangeSheet(kind));
  const b = $(`#dlg [data-act="${act}"][data-a="${a.join('|')}"]`);
  if (b && !b.disabled) b.focus();
};
const burst = (r) => petals(r.left + Math.min(22, r.width / 2), r.top + r.height / 2);

async function importFile(file) {
  let d;
  try {
    d = JSON.parse(await file.text());
  } catch {
    return toast('That file could not be read. Choose a Bloom plan or backup file.');
  }
  if (d && d.app === 'bloom-add') {
    if (!S) return toast('Open your plan first, then add this file.');
    let ok;
    commit(() => {
      ok = applyAdd(d);
    });
    return toast(ok ? 'Added to your plan.' : 'You already added this one.');
  }
  if (!d || d.app !== 'bloom') return toast('That is not a Bloom file. Choose your plan or a backup.');
  const go = async () => {
    const { photos, ...rest } = d;
    try {
      replacePlanner(normalise(rest));
      Calc.build();
      Calc.overall();
    } catch (e) {
      console.error(e);
      loadState();
      render();
      return toast('That file is damaged, so nothing was changed.');
    }
    if (!saveState()) return;
    let lost = false;
    if (photos && typeof photos === 'object')
      for (const [k, v] of Object.entries(photos))
        if (/^data:image\/(jpeg|png|webp);base64,/.test(v))
          await Photos.put(k, v).catch(() => {
            lost = true;
          });
    location.hash = 'home';
    render(true);
    toast(
      lost
        ? 'Restored, but some photos did not fit.'
        : S.profile.name
          ? `Welcome, ${S.profile.name}.`
          : 'Everything is back.',
    );
  };
  if (S)
    openForm({
      title: 'Replace what is here?',
      intro: `This file will replace everything in your planner${Cloud.session() ? ', on all your devices' : ''}. Download a backup first if you are unsure.`,
      fields: [],
      saveLabel: 'Replace',
      save: go,
    });
  else go();
}

function arrangeSheet(kind) {
  const l = arranged(kind),
    names = Object.fromEntries(ALL[kind]),
    pg = kind === 'pages',
    move = (d) => (
      <>
        <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
          <path d={d < 0 ? 'M6 15l6-7 6 7' : 'M6 9l6 7 6-7'} />
        </svg>
      </>
    );
  return (
    <>
      <h2 style={{ marginBottom: '6px' }}>{pg ? 'Your pages' : 'Your Home cards'}</h2>
      <p className="soft" style={{ marginBottom: '12px' }}>
        {pg
          ? 'The star puts a page in the bar at the bottom of your phone. You can have four.'
          : 'Water and College dates appear first when visible.'}
      </p>
      <div className="list">
        {items(
          l.map((k, i) => {
            const n = pg ? pageName(k) : names[k],
              off = isOff(kind, k),
              fixed = pg && (k === 'home' || k === 'settings'),
              b = (d, label, dis) => (
                <>
                  <button
                    type="button"
                    className="ib"
                    aria-label={label}
                    disabled={dis}
                    {...at('mv', kind, k, d)}
                  >
                    {move(d)}
                  </button>
                </>
              );
            return (
              <>
                <div className={`item arr ${off ? 'is-off' : ''}`}>
                  <span className="grow t">{n}</span>
                  {pg ? (
                    <>
                      <button
                        type="button"
                        className={`ib ${tabs().includes(k) ? 'on' : ''}`}
                        aria-pressed={tabs().includes(k)}
                        aria-label={`${n} in the phone bar`}
                        {...at('tab', k)}
                      >
                        {icon('star')}
                      </button>
                      {ib('edit', 'Rename ' + n, 'rename', k)}
                    </>
                  ) : (
                    ''
                  )}
                  {b(-1, `Move ${n} up`, !i)}
                  {b(1, `Move ${n} down`, i === l.length - 1)}
                  {fixed ? (
                    <>
                      <span style={{ width: '58px' }}></span>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="link sm"
                        style={{ width: '58px' }}
                        {...at('hide', kind, k)}
                      >
                        {off ? 'Show' : 'Hide'}
                      </button>
                    </>
                  )}
                </div>
              </>
            );
          }),
        )}
      </div>
    </>
  );
}

export { ACT };
