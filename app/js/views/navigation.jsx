import React from 'react';
import { S, find } from '../store.js';
import { Cloud } from '../cloud.js';
import { blossom } from '../illustrations.jsx';
const NAV = [
  ['home', 'Home'],
  ['vision', 'Vision board'],
  ['goals', 'Goals'],
  ['college', 'College'],
  ['habits', 'Habits'],
  ['day', 'Today'],
  ['week', 'Week'],
  ['month', 'Month'],
  ['money', 'Money'],
  ['health', 'Health'],
  ['bucket', 'Bucket list'],
  ['journal', 'Journal'],
  ['wins', 'Achievements'],
  ['insights', 'Insights'],
  ['study', 'Study'],
  ['focus', 'Focus'],
  ['career', 'Career'],
  ['garden', 'Garden'],
  ['settings', 'Settings'],
];
const HOME = [
  ['overview', 'Daily overview'],
  ['water', 'Water'],
  ['college', 'College dates'],
  ['today', 'Today'],
  ['branch', 'Your branch'],
  ['countdown', 'Days left'],
  ['aff', 'Affirmation'],
  ['move', 'Steps and Move ring'],
  ['coming', 'Coming up'],
  ['hard', 'Hard day'],
];
/* Names, order and visibility that each person sets for themselves. */
const ALL = { pages: NAV, home: HOME };
const arranged = (kind) => {
  const o = S.settings.order[kind],
    all = ALL[kind].map((x) => x[0]);
  return [...o.filter((k) => all.includes(k)), ...all.filter((k) => !o.includes(k))];
};
const isOff = (kind, k) => k !== 'settings' && k !== 'home' && S.settings.hidden[kind].includes(k);
const pageName = (k, d) => S.settings.names[k] || d || NAV.find((n) => n[0] === k)[1];
const nav = () =>
  arranged('pages')
    .filter((k) => !isOff('pages', k))
    .map((k) => [k, pageName(k)]);
const tabs = () => {
  const l = S.settings.tabs.filter((k) => NAV.some((n) => n[0] === k) && !isOff('pages', k)).slice(0, 4);
  return l.length ? l : ['home'];
};
const brand = () => S.settings.names.brand || 'Bloom';
const tracker = (id) =>
  find(S.settings.trackers, id) || { id, l: { out: 'Takeaway meals' }[id] || id, u: '', off: true };
const fromHome = () => S.settings.names.txhome || 'Money from home';
const where = () =>
  Cloud.session() ? 'It is saved privately in your account.' : 'It stays in this browser and your backups.';
const goalOpts = () => [['', 'No goal'], ...S.goals.map((g) => [g.id, g.title])];
const counterOpts = () => [
  ['', 'Nothing, just track it'],
  ...S.goals.flatMap((g) =>
    g.actions
      .filter((a) => a.type === 'count' && !a.source)
      .map((a) => [g.id + '/' + a.id, `${g.short || g.title}: ${a.title}`]),
  ),
];
const linkName = (l) => {
  const g = l && find(S.goals, l.goalId);
  return g ? g.short || g.title : '';
};
const blossomIco = (p, off) => (
  <svg className="goal-ico" viewBox={p <= 0 && !off ? '-17 -20 34 34' : '-28 -28 56 56'} aria-hidden="true">
    {blossom(p, off)}
  </svg>
);

export {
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
  blossomIco,
  tracker,
  where,
  linkName,
};
