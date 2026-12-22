/* ---------- Merging two versions that both started from the same base ---------- */
export function same(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b))
    return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
  for (const k in a) if (!same(a[k], b[k])) return false;
  for (const k in b) if (b[k] !== undefined && a[k] === undefined) return false;
  return true;
}
export function merge3(b, m, t, key) {
  if (same(m, t)) return m;
  if (same(m, b)) return t;
  if (same(t, b)) return m;
  if (m === undefined) return t;
  if (t === undefined) return m; // A change beats a deletion, so nothing written is lost.
  if (Array.isArray(m) && Array.isArray(t)) {
    const B = Array.isArray(b) ? b : [],
      all = [...m, ...t];
    if (all.every((x) => x === null || typeof x !== 'object'))
      return [
        ...m.filter((x) => t.includes(x) || !B.includes(x)),
        ...t.filter((x) => !m.includes(x) && !B.includes(x)),
      ];
    if (!all.every((x) => x && x.id)) return m;
    const ids = (l) => l.map((x) => x.id),
      order = (x, y) => {
        const X = ids(x),
          Y = ids(y);
        return same(
          X.filter((i) => Y.includes(i)),
          Y.filter((i) => X.includes(i)),
        );
      };
    const lead = !order(t, B) && order(m, B) ? t : m,
      rest = ids(lead === t ? m : t),
      out = ids(lead);
    rest.forEach((id, i) => {
      if (!out.includes(id)) out.splice(i ? out.indexOf(rest[i - 1]) + 1 : 0, 0, id);
    });
    return out
      .map((id) =>
        merge3(
          B.find((x) => x.id === id),
          m.find((x) => x.id === id),
          t.find((x) => x.id === id),
        ),
      )
      .filter((x) => x !== undefined);
  }
  if (m && t && typeof m === 'object' && typeof t === 'object' && !Array.isArray(m) && !Array.isArray(t)) {
    const o = {},
      B = b && typeof b === 'object' ? b : {};
    for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) {
      const v = merge3(B[k], m[k], t[k], k);
      if (v !== undefined) o[k] = v;
    }
    // Two devices can record the same volume independently. Count new pours by ID
    // only if both totals reflect those pours and neither side manually reset the day.
    if (m.waterPours && t.waterPours && o.waterPours) {
      const delta = (day) =>
        Object.entries(day.waterPours).reduce(
          (n, [id, ml]) => n + (Object.hasOwn(B.waterPours || {}, id) ? 0 : Number(ml)),
          0,
        );
      const base = Math.round((B.water || 0) * 1000);
      if ([m, t].every((day) => base + delta(day) === Math.round((day.water || 0) * 1000))) {
        const total = Math.max(0, base + delta(o));
        if (total) o.water = total / 1000;
        else delete o.water;
      }
    }
    return o;
  }
  if (typeof m === 'number' && typeof t === 'number') {
    if (key === 'water')
      return b === undefined ? Math.max(m, t) : Math.max(0, Math.round((m + t - b) * 1000) / 1000);
    if (key === 'steps' || key === 'move') return Math.max(m, t);
  }
  return m;
}
