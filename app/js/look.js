import {clamp,S} from './store.js'

/* Each person's own colours. Sakura is the original. Any other colour turns the whole palette, artwork included,
   and then checks that text is still easy to read. */

const TINTS = [['', 'Sakura'], ['#8a63c4', 'Lavender'], ['#2f7fb5', 'Ocean'], ['#3f8a5a', 'Forest'], ['#c8643a', 'Sunset'], ['#6f6b73', 'Stone']];
const FONTS = { elegant: ['Elegant', "'Instrument Serif',Georgia,serif", 400, 1.06], clean: ['Clean', "'DM Sans',system-ui,sans-serif", 600, .8], book: ['Bookish', "Georgia,'Times New Roman',serif", 400, .86] };

const Look = {
  now: null, VARS: ['bg', 'sky', 'ink', 'soft', 'acc', 'on', 'acc2', 'line', 'p1', 'p2', 'a1', 'a2', 'a3', 'paper', 'deep', 'cloth1', 'cap', 'card', 'bark'],
  rgb: h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); },
  lch(h) { const [r, g, b] = Look.rgb(h), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b), A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s; return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), Math.atan2(B, A)]; },
  hex([L, C, H]) {
    for (; ; C *= .94) {
      const A = C * Math.cos(H), B = C * Math.sin(H), l = (L + .3963377774 * A + .2158037573 * B) ** 3, m = (L - .1055613458 * A - .0638541728 * B) ** 3, s = (L - .0894841775 * A - 1.291485548 * B) ** 3;
      const c = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
      if (C < .001 || c.every(v => v > -.0005 && v < 1.0005)) return '#' + c.map(v => { v = clamp(v); return Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)).toString(16).padStart(2, '0'); }).join('');
    }
  },
  lum: h => { const [r, g, b] = Look.rgb(h); return .2126 * r + .7152 * g + .0722 * b; },
  contrast: (a, b) => { const [x, y] = [Look.lum(a), Look.lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); },
  /* Turn one colour set towards the chosen colour. */
  turn(base, tint, dark) {
    const [, c0, h0] = Look.lch('#bd4f70'), [, c1, h1] = Look.lch(tint), k = clamp(c1 / c0, 0, 1.25), out = {}, move = h => { const [L, C, H] = Look.lch(h); return Look.hex([L, C * k, H + h1 - h0]); };
    for (const v in base) out[v] = base[v].replace(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi, move);
    const fix = (v, on, min) => { let [L, C, H] = Look.lch(out[v]); while (on.some(o => Look.contrast(out[v], out[o]) < min) && L > .05 && L < .98) { L += dark ? .01 : -.01; out[v] = Look.hex([L, C, H]); } };
    fix('ink', ['bg', 'card'], 7); fix('soft', ['bg', 'card', 'a1'], 4.6); fix('acc', ['bg', 'card', 'on'], 4.5); fix('acc2', ['bg', 'card', 'a1'], 4.6); return out;
  },
  apply(dark) {
    const s = S ? S.settings : {}, tint = s.seasons ? ["#5980ad","","#34866e","#bb623d"][Math.floor(((new Date().getMonth()+1)%12)/3)] : /^#[0-9a-f]{6}$/i.test(s.tint) ? s.tint : '', f = FONTS[s.font] || FONTS.elegant, key = [dark, tint, s.font].join(); if (key === Look.now) return; Look.now = key;
    const r = document.documentElement; Look.VARS.forEach(v => r.style.removeProperty('--' + v)); ['--head', '--hw', '--hk'].forEach((v, i) => r.style.setProperty(v, f[i + 1]));
    if (!tint) return; const css = getComputedStyle(r), base = Object.fromEntries(Look.VARS.map(v => [v, css.getPropertyValue('--' + v).trim()])), out = Look.turn(base, tint, dark); for (const v in out) r.style.setProperty('--' + v, out[v]);
  }
};

export {TINTS,Look,FONTS}
