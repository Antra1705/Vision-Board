// Both the open planner and the scheduled worker evaluate the same local wall-clock slots.
export const defaults = { academic: true, tasks: true, water: 0, lead: 1, hour: 9 };
const pad = (n) => String(n).padStart(2, '0');
const academic = ['assignment', 'project', 'quiz', 'exam'];
export function clockAt(now, zone) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return p.year + '-' + p.month + '-' + p.day + 'T' + p.hour + ':' + p.minute;
}
export function upcoming(plan, prefs) {
  return [
    ...(prefs.academic ? plan.due.filter((x) => academic.includes(x.kind)) : []),
    ...(prefs.tasks ? plan.tasks.filter((x) => x.scope === 'day').map((x) => ({ ...x, kind: 'task' })) : []),
  ].filter((x) => !x.done && /^\d{4}-\d\d-\d\d$/.test(x.date));
}
const title = (x) => [x.tentative ? 'Tentative ·' : '', x.course, x.title].filter(Boolean).join(' ');
const minute = 60000;
export function alertsAt(plan, prefs, clock) {
  const now = Date.parse(clock + ':00Z'),
    today = clock.slice(0, 10),
    alerts = [];
  for (const x of upcoming(plan, prefs)) {
    const when = Date.parse(x.date + 'T' + (x.time || pad(prefs.hour) + ':00') + ':00Z');
    const slots = [];
    if (prefs.lead)
      slots.push([
        Date.parse(x.date + 'T' + pad(prefs.hour) + ':00:00Z') - prefs.lead * 86400000,
        prefs.lead === 1 ? 'Tomorrow' : 'In ' + prefs.lead + ' days',
      ]);
    if (x.time) slots.push([when - 60 * minute, 'At ' + x.time]);
    else slots.push([when, 'Today']);
    for (const [at, label] of slots) {
      if (!(now >= at && now - at < 60 * minute)) continue;
      alerts.push({
        id: x.id + '-' + at,
        body: label + ' · ' + title(x),
        route: x.kind === 'task' ? 'day/' + x.date : 'college',
      });
    }
  }
  const hour = Number(clock.slice(11, 13));
  if (
    prefs.water &&
    hour >= 9 &&
    hour <= 20 &&
    (hour - 9) % prefs.water === 0 &&
    Number(plan.health?.[today]?.water || 0) < Number(plan.settings?.waterGoal || 2)
  ) {
    alerts.push({ id: 'water-' + today + '-' + hour, body: 'Time for a glass of water.', route: 'health' });
  }
  return alerts;
}
function escapeText(s) {
  return String(s)
    .replace(/\\/g, '\\\\')
    .replace(/\r\n?|\n/g, '\\n')
    .replace(/[,;]/g, (c) => '\\' + c);
}
function fold(line) {
  let bytes = 0,
    out = '';
  for (const c of line) {
    const length = new TextEncoder().encode(c).length;
    if (bytes + length > 75) {
      out += '\r\n ';
      bytes = 1;
    }
    out += c;
    bytes += length;
  }
  return out;
}
export function calendarFile(plan, prefs, today) {
  const events = upcoming(plan, prefs).filter((x) => x.date >= today);
  if (!events.length) return '';
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bloom//Planner//EN', 'CALSCALE:GREGORIAN'];
  for (const x of events) {
    const start =
      x.date.replaceAll('-', '') + 'T' + (x.time || pad(prefs.hour) + ':00').replace(':', '') + '00';
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + escapeText(x.id) + '@bloom.local',
      'DTSTAMP:' + stamp,
      'SUMMARY:' + escapeText(title(x)),
    );
    if (x.time) lines.push('DTSTART:' + start, 'DURATION:PT1H');
    else {
      const last = x.end && x.end > x.date ? x.end : x.date;
      const end = new Date(last + 'T00:00Z');
      end.setUTCDate(end.getUTCDate() + 1);
      lines.push(
        'DTSTART;VALUE=DATE:' + start.slice(0, 8),
        'DTEND;VALUE=DATE:' + end.toISOString().slice(0, 10).replaceAll('-', ''),
      );
    }
    if (x.place) lines.push('LOCATION:' + escapeText(x.place));
    if (prefs.lead)
      lines.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        x.time ? 'TRIGGER:-P' + prefs.lead + 'D' : 'TRIGGER:-PT' + (24 * prefs.lead - prefs.hour) + 'H',
        'DESCRIPTION:Bloom reminder',
        'END:VALARM',
      );
    lines.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      x.time ? 'TRIGGER:-PT1H' : 'TRIGGER:PT' + prefs.hour + 'H',
      'DESCRIPTION:Bloom reminder',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
