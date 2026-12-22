const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const month =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const named = new RegExp(
  '\\b(?:(\\d{1,2})(?:st|nd|rd|th)?[- ]+(' +
    month +
    ')|(' +
    month +
    ')[- ]+(\\d{1,2})(?:st|nd|rd|th)?)(?:,?[- ]+(20\\d{2}))?\\b',
  'i',
);
const pad = (n) => String(n).padStart(2, '0');
const dateOf = (year, m, d) => year + '-' + pad(+m) + '-' + pad(+d);
function extractDate(line, today) {
  const rel = line.match(/\b(today|tomorrow)\b/i);
  if (rel) {
    const date = new Date(today + 'T12:00:00Z');
    if (rel[0].toLowerCase() === 'tomorrow') date.setUTCDate(date.getUTCDate() + 1);
    return [rel[0], date.toISOString().slice(0, 10)];
  }
  const iso = line.match(/\b(20\d\d)-(\d\d?)-(\d\d?)\b/);
  if (iso) return [iso[0], dateOf(iso[1], iso[2], iso[3])];
  const dm = line.match(/\b(\d\d?)[/-](\d\d?)(?:[/-](20\d\d|\d\d))?\b/);
  const text = line.match(named);
  if (!dm && !text) return [];
  const m = dm ? dm[2] : months.indexOf((text[2] || text[3]).slice(0, 3).toLowerCase()) + 1;
  const d = dm ? dm[1] : text[1] || text[4];
  let year = dm ? dm[3] : text[5];
  if (year?.length === 2) year = '20' + year;
  const candidate = dateOf(year || today.slice(0, 4), m, d);
  return [(dm || text)[0], !year && candidate < today ? dateOf(+today.slice(0, 4) + 1, m, d) : candidate];
}
const clean = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
export const signature = (x) => [x.kind, clean(x.course || ''), clean(x.title), x.date].join('|');
export function parseLine(raw, today, existing = []) {
  let line = raw.trim().replace(/^[-•*]\s*/, '');
  const move = /^(?:please )?(?:move|shift|reschedule|postpone|change)\b/i.test(line);
  line = line.replace(
    /^(?:please )?(?:move|shift|reschedule|postpone|change|add|schedule|set|create|remind me (?:of|about|to))\s+(?:(?:my|an?|the)\s+)?/i,
    '',
  );
  const [token, date] = extractDate(line, today);
  if (!token || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)
    return { error: 'Use a valid date, such as 12 March 2027.' };
  line = line.replace(token, ' ');
  if (extractDate(line, today).length) return { error: 'Use one date per line.' };
  const clock = line.match(/\b(\d{1,2})(?::(\d\d)\s*(am|pm)?|\s*(am|pm))\b/i);
  let time = '';
  if (clock) {
    const h = +clock[1],
      m = +(clock[2] || 0),
      ampm = (clock[3] || clock[4])?.toLowerCase();
    if (m > 59 || (ampm ? h < 1 || h > 12 : h > 23)) return { error: 'Check the time.' };
    time = pad(ampm ? (h % 12) + (ampm === 'pm' ? 12 : 0) : h) + ':' + pad(m);
    line = line.replace(clock[0], ' ');
  } else if (/\bat\s+\d|\d:\d/.test(line)) return { error: 'Use a time like 9 am or 14:30.' };
  const course = line.match(/\b[A-Z]{2,5}\d{3,4}[A-Z]?\b/i)?.[0] || '';
  const title = line
    .replace(course, ' ')
    .replace(/\b(on|at|due|by|to|for)\b(?=\s*(?:$|on\b|at\b|by\b|to\b))/gi, ' ')
    .replace(/^[\s,:–-]+|[\s,.:–-]+$/g, '')
    .replace(/\s+/g, ' ');
  const kind = /\bquiz(?:zes)?\b/i.test(title)
    ? 'quiz'
    : /\b(exams?|examination|test|midterm|final|cat|fat|practical)\b/i.test(title)
      ? 'exam'
      : /\bproject\b/i.test(title)
        ? 'project'
        : /\b(assignment|submission|report|homework|assessment|da)\b/i.test(title)
          ? 'assignment'
          : '';
  if (move) {
    const matches = existing.filter(
      (x) =>
        !x.done &&
        (!course || x.course?.toUpperCase() === course.toUpperCase()) &&
        [x.title, [x.name, x.title].join(' ')].some((t) => clean(t) === clean(title)),
    );
    if (matches.length !== 1 || (matches[0].end && matches[0].end !== matches[0].date))
      return {
        error: 'Use the exact title and course code for a single open item. Edit date ranges in College.',
      };
    const x = matches[0];
    return { ...x, date, end: '', time: time || x.time || '', previous: x.date, original: JSON.stringify(x) };
  }
  if (!kind || !title) return { error: 'Include quiz, exam, project or assignment and a title.' };
  return { kind, title, date, time, course: course.toUpperCase(), done: null };
}
