export const points = { S: 10, A: 9, B: 8, C: 7, D: 6, E: 5, F: 0 };
export const levels = Object.keys(points);
export const parts = ['CAT 1', 'CAT 2', 'DA', 'Quiz', 'FAT'];
export const defaults = {
  minimum: 75,
  present: 0,
  total: 0,
  cuts: '90 80 70 60 50 40',
  w0: 15,
  w1: 15,
  w2: 20,
  w3: 10,
  w4: 40,
  m0: 50,
  m1: 50,
  m2: 100,
  m3: 100,
  m4: 100,
};
export function attendance({ minimum, present, total }) {
  const balance = 100 * present - minimum * total;
  if (!total) return 'No classes logged';
  return (
    ((100 * present) / total).toFixed(1) +
    '% · ' +
    (balance >= 0
      ? Math.floor(balance / minimum) + ' can be missed'
      : minimum === 100
        ? 'Below 100%'
        : 'Attend the next ' + Math.ceil(-balance / (100 - minimum)))
  );
}
export function estimate(record, goal, partialDA) {
  const cuts = record.cuts.trim().split(/[ ,]+/).map(Number);
  if (
    cuts.length !== 6 ||
    cuts.some((v, i) => !Number.isFinite(v) || v < 0 || v > 100 || (i && v >= cuts[i - 1]))
  )
    return { error: 'Enter six descending cutoffs from 100 to 0.' };
  let earned = 0,
    weight = 0,
    all = 0;
  for (let i = 0; i < 5; i++) {
    const w = record['w' + i],
      m = record['m' + i],
      s = record['s' + i];
    if (w === '' || w < 0 || m <= 0 || s > m || s < 0)
      return { error: 'Check the weights, maximum and scores for ' + parts[i] + '.' };
    all += w;
    if (i === 2 && partialDA && partialDA.weight <= w && (s === undefined || s === '')) {
      weight += partialDA.weight;
      earned += partialDA.points;
    } else if (s !== undefined && s !== '') {
      weight += w;
      earned += (w * s) / m;
    }
  }
  if (Math.abs(all - 100) > 0.00001) return { error: 'Weights must add up to 100.' };
  const pct = weight ? (earned * 100) / weight : 0;
  const grade = weight ? levels[cuts.findIndex((c) => pct + 1e-8 >= c)] || 'F' : null;
  const target = cuts[levels.indexOf(goal)] ?? 0;
  const needed =
    record.w4 && Math.abs(weight + record.w4 - 100) < 1e-5 && (record.s4 == null || record.s4 === '')
      ? Math.max(0, Math.ceil(((target - earned) * record.m4) / record.w4 - 1e-8))
      : null;
  return { earned, weight, pct, grade, needed };
}
export const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const clock = (n) =>
  String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
export function free(busy, start, end, size = 45) {
  const out = [];
  for (let n = Math.ceil(start / 5) * 5; n + size <= end;) {
    if (busy.some(([a, b]) => n < b && n + size > a)) n += 5;
    else {
      out.push(clock(n));
      n += size + 10;
    }
  }
  return out;
}
