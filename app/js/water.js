import { num, S, commit, uid } from './store.js';
import { $, calm, petals, toast, nf } from './ui.jsx';

/* The glass of water. Amounts are kept in litres in S.health[day].water, the same number the Health chart uses. */

const Water = {
  glass: () => num(S.settings.glass) || 250,
  goal: () => Math.round((num(S.settings.waterGoal) || 2) * 1000),
  ml: (d) => Math.round(num((S.health[d] || {}).water) * 1000),
  set(d, ml, pour = false) {
    const h = (S.health[d] = S.health[d] || {});
    const delta = Math.round(ml) - Water.ml(d);
    if (delta && pour) (h.waterPours ??= {})[uid()] = delta;
    else if (delta) delete h.waterPours;
    if (ml > 0) h.water = Math.round(ml) / 1000;
    else delete h.water;
    if (!Object.keys(h).length) delete S.health[d];
  },
  /* Save, then pour into the freshly drawn glass. */
  change(d, ml) {
    const was = Water.ml(d),
      now = Math.max(0, ml);
    if (was === now) return;
    commit(() => Water.set(d, now, true));
    const g = $('.glass');
    if (!g || now < was) return;
    g.classList.remove('pour');
    void g.offsetWidth;
    g.classList.add('pour');
    if (calm()) return;
    const r = g.getBoundingClientRect();
    if (was < Water.goal() && now >= Water.goal()) {
      setTimeout(() => petals(r.left + r.width / 2, r.top + r.height * 0.3, 30), 650);
      toast(`${nf(Water.goal() / 1000)} litres. That's your water goal for the day.`);
    }
  },
};

export { Water };
