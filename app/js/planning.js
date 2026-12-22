import { D, S, Calc, uid, commit } from './store.js';
import { points, estimate, defaults, minutes, free } from './academics.js';
export const courses = () => S.settings.semester?.courses || [];
// When all lab assessments are listed, use their weights as the complete scheme.
export function assessments(c) {
  return S.due.filter((x) => x.course === c.id && Calc.submits(x) && x.marks > 0 && x.weight > 0);
}
export function record(c) {
  const rows = assessments(c),
    whole = rows.reduce((s, x) => s + Number(x.weight), 0) === 100;
  const scheme = whole ? { w0: 0, w1: 0, w2: 100, w3: 0, w4: 0 } : {};
  return { ...defaults, ...scheme, ...S.marks?.[c.id] };
}
export function forecast(c) {
  const r = record(c);
  const rows = assessments(c).filter(
    (x) => x.score !== '' && x.score != null && x.score >= 0 && x.score <= x.marks,
  );
  if (!rows.length || (r.s2 !== undefined && r.s2 !== '')) return estimate(r, c.grade);
  const weight = rows.reduce((s, x) => s + Number(x.weight), 0);
  if (weight > r.w2) return estimate(r, c.grade);
  const points = rows.reduce((s, x) => s + (x.weight * x.score) / x.marks, 0);
  // Calculate partial DA results without treating ungraded assignments as zero.
  return { ...estimate(r, c.grade, { points, weight }), auto: true };
}
export function gpa() {
  const list = courses(),
    target = S.settings.semester?.target || 9.5;
  let credits = 0,
    sum = 0,
    graded = 0;
  for (const c of list) {
    const g = forecast(c).grade;
    credits += +c.credits;
    sum += c.credits * points[g || c.grade];
    if (g) graded++;
  }
  if (!credits) return 'Add a course to estimate GPA.';
  const value = sum / credits;
  return (
    value.toFixed(2) +
    ' GPA · ' +
    Math.abs(value - target).toFixed(2) +
    (value >= target ? ' above ' : ' below ') +
    target +
    ' · ' +
    graded +
    ' of ' +
    list.length +
    ' estimated from scores, rest planned'
  );
}
export function slots(date, size = 45) {
  if (S.rest.includes(date)) return [];
  const busy = Calc.classes(date).map((c) => [
    minutes(c.start),
    c.end ? minutes(c.end) : minutes(c.start) + 60,
  ]);
  for (const x of [...Calc.tasks('day', date), ...Calc.dueOn(date), ...Calc.dueIn(date, date)])
    if (x.time) busy.push([minutes(x.time), minutes(x.time) + (+x.mins || (x.kind === 'exam' ? 180 : 60))]);
  const now = new Date();
  return free(
    busy,
    date === D.today() ? Math.max(480, now.getHours() * 60 + now.getMinutes() + 5) : 480,
    21 * 60,
    size,
  );
}
export function pending() {
  return S.due
    .filter((x) => !Calc.passed(x) && !Calc.info(x))
    .map((x) => ({ ...x, date: Calc.submits(x) ? Calc.last(x) : x.date }))
    .sort(Calc.byDate);
}
export function clashes() {
  const t = D.today(),
    end = D.add(t, 365);
  const list = [
    ...pending(),
    ...Calc.steps(t, end)
      .filter((x) => !Calc.reached(x))
      .map((x) => ({ date: x.date, title: x.a.title })),
  ]
    .filter((x) => x.date >= t)
    .sort(Calc.byDate);
  return [...new Set(list.map((x) => x.date))].flatMap((date) => {
    const items = list.filter((x) => x.date === date);
    if (items.length < 2) return [];
    const close = list.filter((x) => x.date !== date && Math.abs(D.diff(x.date, date)) <= 3);
    return [{ date, items, close }];
  });
}
export function plan(exams = false) {
  const t = D.today(),
    clash = typeof exams === 'string';
  const start = clash && D.add(exams, -7) > t ? D.add(exams, -7) : t;
  const days = Array.from({ length: clash ? 7 : exams ? 21 : 7 }, (_, i) => D.add(start, i));
  const available = days.map((date) => ({ date, times: slots(date).slice(0, 2) }));
  const rows = [],
    missed = [];
  for (const x of pending().filter((x) =>
    clash
      ? x.date === exams
      : x.date <= D.add(days.at(-1), 7) && (!exams || ['quiz', 'exam'].includes(x.kind)),
  )) {
    const revision = ['quiz', 'exam'].includes(x.kind);
    const modules = (S.modules || []).filter(
      (m) => m.course && m.course.toLowerCase() === x.course?.toLowerCase() && m.stage !== 'Revised',
    );
    const topics =
      revision && exams
        ? modules.length
          ? modules.map((m) => m.title)
          : ['Review', 'Practice']
        : [revision ? 'Review' : 'Work on'];
    for (const topic of topics) {
      const source = x.id + '|' + topic;
      if (S.tasks.some((k) => k.source === source)) continue;
      const title = [topic, x.course, x.title].filter(Boolean).join(' · ');
      const day = available
        .filter(
          (d) =>
            d.times.length &&
            (x.date < t ||
              d.date < x.date ||
              (d.date === x.date && x.time && minutes(d.times[0]) + 45 <= minutes(x.time))),
        )
        .sort((a, b) => b.times.length - a.times.length)[0];
      if (!day) {
        missed.push(title);
        continue;
      }
      rows.push({ date: day.date, time: day.times.shift(), title, source, mins: 45 });
    }
  }
  if (!exams) {
    for (const k of Calc.tasks('day', t).filter((k) => !k.done && k.star && !k.time)) {
      const source = 'priority|' + k.id;
      const day = available[0];
      if (!day.times.length || S.tasks.some((x) => x.source === source)) continue;
      rows.push({ date: t, time: day.times.shift(), title: k.title, source, taskId: k.id, mins: 45 });
    }
  }
  return { rows: rows.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)), missed };
}
export function savePlan(rows) {
  const next = rows.filter(
    (r) => !S.tasks.some((k) => k.source === r.source) && slots(r.date).includes(r.time),
  );
  commit(
    () =>
      next.forEach((r) => {
        if (r.taskId) {
          const task = S.tasks.find((x) => x.id === r.taskId);
          if (task && !task.done && !task.time) Object.assign(task, { time: r.time, mins: r.mins });
        } else S.tasks.push({ ...r, id: uid(), scope: 'day', done: null });
      }),
    next.length + ' study blocks added.',
    true,
  );
}
export function rollover() {
  if (!S?.settings.rollover) return;
  const date = D.today(),
    late = S.tasks.filter((k) => k.scope === 'day' && !k.done && k.date < date);
  if (late.length)
    commit(
      () =>
        late.forEach((k) => {
          k.date = date;
          k.time = '';
        }),
      'Unfinished tasks moved to today.',
      true,
    );
}
