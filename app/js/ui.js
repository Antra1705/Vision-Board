'use strict';
/* Shared building blocks: safe text, buttons, forms, charts, toasts, petals. */

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (q, el = document) => el.querySelector(q);
const pct = p => Math.round(p * 100);
const nf = n => (Math.round(n * 100) / 100).toLocaleString('en-IN');
const cur = () => S.settings.cur || '₹';
const rs = n => (n < 0 ? '−' : '') + cur() + Math.abs(Math.round(n)).toLocaleString('en-IN');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* data-act names an entry in ACT (actions.js); data-a carries its arguments. */
const at = (act, ...a) => `data-act="${act}" data-a="${esc(a.join('|'))}"`;
const btn = (label, act, cls = '', ...a) => `<button type="button" class="btn ${cls}" ${at(act, ...a)}>${label}</button>`;
const ib = (ic, label, act, ...a) => `<button type="button" class="ib" aria-label="${esc(label)}" title="${esc(label)}" ${at(act, ...a)}>${icon(ic)}</button>`;
const link = (label, act, ...a) => `<button type="button" class="link" ${at(act, ...a)}>${label}</button>`;
const check = (on, label, act, ...a) => `<button type="button" class="ck" role="checkbox" aria-checked="${on === 2 ? 'mixed' : !!on}" aria-label="${esc(label)}" ${at(act, ...a)}><i></i></button>`;
const empty = (text, button = '') => `<div class="empty"><p>${text}</p>${button}</div>`;
const headBar = (title, text = '', acts = '') => `<header class="head"><div><h1 tabindex="-1">${title}</h1>${text ? `<p>${text}</p>` : ''}</div><div class="acts">${acts}</div></header>`;

/* Rings and bars remember their last value so they glide instead of jumping. */
const lastV = {};
const bar = (p, key, label, marks = []) => `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct(p)}" aria-label="${esc(label)}" data-v="${(p * 100).toFixed(2)}" data-vk="${esc(key)}">` + `<i></i>${marks.map(m => `<b style="left:${m}%"></b>`).join('')}</div>`;
const ring = (p, key, size, label, text) => `<div class="ring" role="img" aria-label="${esc(label)}" data-v="${(p * 100).toFixed(2)}" data-vk="${esc(key)}"><svg width="${size}" height="${size}" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.915" stroke-width="2.6"/><circle cx="18" cy="18" r="15.915" stroke-width="2.6" ${p <= 0 ? 'opacity="0"' : ''}/></svg><span style="font-size:${size * .27}px">${text ?? pct(p) + '%'}</span></div>`;
function animateValues() {
  const l = [...document.querySelectorAll('[data-vk]')];
  l.forEach(e => e.style.setProperty('--v', lastV[e.dataset.vk] ?? 0)); void document.body.offsetWidth;
  l.forEach(e => { e.style.setProperty('--v', e.dataset.v); lastV[e.dataset.vk] = e.dataset.v; });
}

/* ---------- Toast ---------- */
let toastT;
function toast(msg, undo) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">Undo</button>' : ''}`;
  if (undo) $('button', t).onclick = () => { t.classList.remove('on'); undo(); };
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), undo ? 8000 : 4000);
}

/* ---------- Petals ---------- */
function petals(x, y, n = 9, shower = false, drop = false) {
  if (calm()) return;
  const css = getComputedStyle(document.documentElement), cols = ['--p1', '--p2', '--gold'].map(c => css.getPropertyValue(c));
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i'); e.className = 'fx'; const s = 7 + Math.random() * 8;
    e.style.cssText = `width:${s}px;height:${s * .62}px;border-radius:60% 40% 60% 40%;background:${cols[i % 3]}`; document.body.append(e);
    const x0 = shower ? Math.random() * innerWidth : x, y0 = shower ? -20 - Math.random() * 160 : y, a = Math.random() * 6.28, r = 26 + Math.random() * 38;
    const x1 = shower ? x0 + (Math.random() - .5) * 240 : x + Math.cos(a) * r, y1 = shower ? innerHeight + 40 : drop ? y + 110 + Math.random() * 110 : y + Math.sin(a) * r + 22, sp = (Math.random() - .5) * 700;
    e.animate([{ transform: `translate(${x0}px,${y0}px) rotate(0)`, opacity: 1 }, { opacity: 1, offset: .6 }, { transform: `translate(${x1}px,${y1}px) rotate(${sp}deg)`, opacity: 0 }], { duration: shower ? 2600 + Math.random() * 2200 : drop ? 1500 + Math.random() * 900 : 750 + Math.random() * 350, easing: shower ? 'linear' : 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => e.remove();
  }
}

/* ---------- Forms: one builder for every add and edit in the app ---------- */
function openForm({ title, fields, save, del, cancel, saveLabel = 'Save', intro = '' }) {
  const dlg = $('#dlg'), opts = (o, v) => o.map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(v ?? '') ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const one = f => {
    const id = 'f-' + f.k, v = f.v ?? '', help = f.help ? `<small id="${id}-h">${f.help}</small>` : '', base = `id="${id}" name="${f.k}" ${f.req ? 'required' : ''} ${f.help ? `aria-describedby="${id}-h"` : ''}`;
    let c;
    if (f.t === 'area') c = `<textarea ${base} rows="${f.rows || 4}" placeholder="${esc(f.ph || '')}">${esc(v)}</textarea>`;
    else if (f.t === 'select') c = `<select ${base}>${opts(f.o, v)}</select>`;
    else if (f.t === 'check') return `<div class="f"><label class="chk"><input type="checkbox" ${base} ${v ? 'checked' : ''}>${f.l}</label>${help}</div>`;
    else if (f.t === 'days') return `<div class="f" role="group" aria-label="${f.l}"><span class="lb">${f.l}</span><div class="days">${DAYS.map((d, i) => `<label><input type="checkbox" name="${f.k}" value="${i}" ${v.includes(i) ? 'checked' : ''}>${d}</label>`).join('')}</div>${help}</div>`;
    else if (f.t === 'many') return `<div class="f" role="group" aria-label="${f.l}"><span class="lb">${f.l}</span>${f.o.map(([k, l]) => `<label class="chk"><input type="checkbox" name="${f.k}" value="${esc(k)}" ${v.includes(k) ? 'checked' : ''}>${esc(l)}</label>`).join('')}${help}</div>`;
    else if (f.t === 'photo') c = `<input type="file" accept="image/*" ${base}>${v && Photos.url[v] ? `<label class="chk"><input type="checkbox" name="${f.k}-rm">Remove the current photo</label>` : ''}`;
    else c = `<input type="${f.t || 'text'}" ${base} value="${esc(v)}" placeholder="${esc(f.ph || '')}" ${f.t === 'number' ? `step="any" ${f.min !== undefined ? `min="${f.min}"` : ''} inputmode="decimal"` : ''} autocomplete="off">`;
    return `<div class="f"><label for="${id}">${f.l}</label>${c}${help}</div>`;
  };
  dlg.innerHTML = `<form novalidate><h2>${esc(title)}</h2><button type="button" class="ib dlg-x" aria-label="Close">${icon('x')}</button>${intro ? `<p class="soft">${intro}</p>` : ''}${fields.map(f => Array.isArray(f) ? `<div class="f2">${f.map(one).join('')}</div>` : one(f)).join('')}<div class="foot">${del ? '<button type="button" class="btn danger">Delete</button>' : ''}<button type="button" class="btn ghost cancel">Cancel</button><button class="btn">${saveLabel}</button></div></form>`;
  const form = $('form', dlg), all = fields.flat();
  $('.dlg-x', dlg).onclick = $('.cancel', dlg).onclick = () => { dlg.close(); if (cancel) cancel(); }; dlg.oncancel = cancel || null;
  if (del) $('.danger', dlg).onclick = () => { dlg.close(); del(); };
  form.onsubmit = async ev => {
    ev.preventDefault(); form.querySelectorAll('.err').forEach(x => x.remove());
    const bad = all.filter(f => { const e = form.elements['f-' + f.k] || $('#f-' + f.k, form); return e && e.checkValidity && !e.checkValidity(); });
    if (bad.length) { bad.forEach(f => $('#f-' + f.k, form).insertAdjacentHTML('afterend', `<small class="err" role="alert">${f.t === 'number' ? 'Enter a number' + (f.min !== undefined ? ` of ${f.min} or more` : '') : 'Please fill this in'}.</small>`)); $('#f-' + bad[0].k, form).focus(); return; }
    const o = {}, fd = new FormData(form);
    for (const f of all) {
      if (f.t === 'check') o[f.k] = fd.has(f.k);
      else if (f.t === 'days') o[f.k] = fd.getAll(f.k).map(Number);
      else if (f.t === 'many') o[f.k] = fd.getAll(f.k);
      else if (f.t === 'photo') { const file = fd.get(f.k); try { o[f.k] = file && file.size ? await Photos.add(file) : fd.has(f.k + '-rm') ? '' : (f.v || ''); } catch (e) { $('#f-' + f.k, form).insertAdjacentHTML('afterend', '<small class="err" role="alert">That photo could not be opened. Try a JPG or PNG.</small>'); return; } }
      else if (f.t === 'number') { const s = String(fd.get(f.k)).trim(); o[f.k] = s === '' ? '' : num(s); }
      else o[f.k] = String(fd.get(f.k) ?? '').trim();
    }
    dlg.close(); save(o);
  };
  dlg.showModal(); const first = $('input,textarea,select', form); if (first && matchMedia('(pointer:fine)').matches) first.focus();
}
function openSheet(html) { const d = $('#dlg'); d.oncancel = null; d.innerHTML = `<div style="padding:26px"><button type="button" class="ib dlg-x" aria-label="Close">${icon('x')}</button>${html}</div>`; $('.dlg-x', d).onclick = () => d.close(); d.showModal(); }

/* ---------- Charts: one series each, hover or focus for values, table underneath ---------- */
const table = (rows, head) => `<details><summary>View as table</summary><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
/* pts: [{label, v (number or null), tip}] */
function plot(kind, pts, { max, min = 0, fmt = nf, label, head = ['When', 'Value'], w = 540 }) {
  const W = innerWidth < 820 ? 380 : w, H = 210, L = 44, R = 10, T = 12, B = 28, vals = pts.filter(p => p.v !== null).map(p => p.v);
  let hi = max ?? Math.max(...vals, 1); if (max === undefined) { const m = 10 ** Math.floor(Math.log10(hi)); hi = Math.ceil(hi / m * 2) / 2 * m; }
  const y = v => T + (H - T - B) * (1 - (v - min) / (hi - min)), step = (W - L - R) / Math.max(1, pts.length), x = i => L + step * (i + .5);
  const ticks = [0, .5, 1].map(k => min + (hi - min) * k), every = Math.ceil(pts.length / (W < 500 ? 5 : 9));
  let g = ticks.map(t => `<path class="grid" d="M${L} ${y(t)}H${W - R}"/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${fmt(t)}</text>`).join('') + pts.map((p, i) => i % every ? '' : `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(p.label)}</text>`).join('');
  if (kind === 'line') { let d = '', gap = true; pts.forEach((p, i) => { if (p.v === null) return void (gap = true); d += `${gap ? 'M' : 'L'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`; gap = false; }); g += `<path class="ln" pathLength="1" d="${d}"/>`; }
  g += pts.map((p, i) => { if (p.v === null) return ''; const w = Math.min(24, step - 3), h = y(min) - y(p.v), r = Math.min(4, h, w / 2);
    const mark = kind === 'line' ? `<circle class="dot" cx="${x(i)}" cy="${y(p.v)}" r="4.5"/>` : h > 0 ? `<path class="col" d="M${x(i) - w / 2} ${y(min)}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}Z"/>` : '';
    return `<g tabindex="0" data-tip="${esc(p.tip || `${p.label}: ${fmt(p.v)}`)}">${mark}<rect class="hit" x="${L + step * i}" y="${T}" width="${step}" height="${H - T - B}"/></g>`; }).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(label)}">${g}</svg></div>${table(pts.filter(p => p.v !== null).map(p => [p.label, fmt(p.v)]), head)}`;
}
