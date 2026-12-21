'use strict';
/* The glass of water. Amounts are kept in litres in S.health[day].water, the same number the Health chart uses. */

const Water = {
  glass: () => num(S.settings.glass) || 250,
  goal: () => Math.round((num(S.settings.waterGoal) || 2) * 1000),
  ml: d => Math.round(num((S.health[d] || {}).water) * 1000),
  set(d, ml) { const h = S.health[d] = S.health[d] || {}; if (ml > 0) h.water = Math.round(ml) / 1000; else delete h.water; if (!Object.keys(h).length) delete S.health[d]; },
  /* Save, then pour into the freshly drawn glass. */
  change(d, ml) {
    const was = Water.ml(d), now = Math.max(0, ml); if (was === now) return;
    commit(() => Water.set(d, now)); const g = $('.glass'); if (!g || now < was) return;
    g.classList.add('pour'); if (calm()) return;
    const r = g.getBoundingClientRect(); if (was < Water.goal() && now >= Water.goal()) { setTimeout(() => petals(r.left + r.width / 2, r.top + r.height * .3, 30), 650); toast(`${nf(Water.goal() / 1000)} litres. That's your water goal for the day.`); }
  }
};

const wave = 'M-120 0' + 'q15-6 30 0t30 0'.repeat(5) + 'V150H-120Z', CUP = 'M15 10H105L94 137Q93 144 86 144H34Q27 144 26 137Z';
const glassArt = p => `<svg viewBox="0 -14 120 164" aria-hidden="true"><defs><clipPath id="cup"><path d="${CUP}"/></clipPath></defs><path d="${CUP}" class="cup-back"/><g clip-path="url(#cup)"><g class="lvl"><path d="${wave}" class="w2"/><path d="${wave}" class="w1"/></g><rect class="stream" x="57" y="-20" width="6" height="170" rx="3"/></g><g class="lvl"><g class="float"><g transform="translate(60 -5) scale(.62)">${blossom(p)}</g></g></g><path d="${CUP}" class="cup"/><path d="M27 26L34 112" class="shine"/></svg>`;
const sipArt = '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M3 3H17L15 20Q15 21 14 21H6Q5 21 5 20Z"/></svg>';

function waterCard(d, full) {
  const g = Water.glass(), ml = Water.ml(d), goal = Water.goal(), p = clamp(ml / goal), n = Math.ceil(goal / g), had = Math.floor(ml / g), left = Math.ceil((goal - ml) / g), L = x => nf(x / 1000);
  const say = !ml ? 'Tap the glass each time you finish one.' : left > 0 ? `${left} more ${left === 1 ? 'glass' : 'glasses'} to go.` : 'Goal reached, and your blossom is open.';
  const wk = [...Array(7)].map((_, i) => D.add(D.monday(d), i));
  return `<section class="card water"><div class="row between"><h2>Water</h2><div class="row" style="gap:0">${ib('minus', `Take away ${g} ml`, 'water', d, -g)}${ib('edit', 'Edit water amounts and goal', 'waterEdit', d)}</div></div>
  <div class="water-in"><button type="button" class="glass" data-v="${(p * 100).toFixed(2)}" data-vk="water${d}" aria-label="Drink a glass, ${g} ml. ${L(ml)} of ${L(goal)} litres so far" ${at('water', d, g)}>${glassArt(p)}</button>
  <div class="grow"><p aria-live="polite"><span class="big num">${L(ml)}</span> <span class="soft">of ${L(goal)} litres</span></p><p class="soft sm" style="margin:4px 0 12px">${say}</p>
  ${n <= 12 ? `<div class="sips" role="group" aria-label="Glasses today">${[...Array(n)].map((_, i) => `<button type="button" aria-pressed="${i < had}" aria-label="${i + 1} ${i ? 'glasses' : 'glass'}" ${at('waterTo', d, i + 1)}>${sipArt}</button>`).join('')}</div>` : ''}
  <div class="acts" style="margin-top:12px">${btn('Add a glass', 'water', 'small', d, g)}${btn('Bottle, 500 ml', 'water', 'ghost small', d, 500)}</div></div></div>
  ${full ? `<div class="wk-water">${wk.map(x => { const v = Water.ml(x), i = `<i style="--p:${pct(clamp(v / goal))}%"></i>${D.fmt(x, { weekday: 'narrow' })}`; return x > D.today() ? `<span>${i}</span>` : `<a href="#health/${x}" ${x === d ? 'aria-current="date"' : ''} data-tip="${D.fmt(x)}: ${L(v)} litres" aria-label="${D.fmt(x)}, ${L(v)} litres">${i}</a>`; }).join('')}</div>` : ''}</section>`;
}
