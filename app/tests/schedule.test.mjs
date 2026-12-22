import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLine } from '../js/dateAssistant.js';
import { defaults, calendarFile, clockAt, alertsAt } from '../js/schedule.js';
import { deliver } from '../netlify/functions/reminders.mjs';

const today = '2026-12-21';
const exam = { id: 'a', kind: 'exam', date: '2027-03-12', time: '14:00', title: 'Algorithms exam' };
const plan = { tasks: [], due: [exam], health: {}, settings: {} };
test('parse academic dates without guessing invalid ones', () => {
  for (const [line, date, time] of [
    ['Please add an algorithms quiz on 12 March at 3 pm', '2027-03-12', '15:00'],
    ['Physics exam 2027-01-02 12:00 am', '2027-01-02', '00:00'],
    ['Maths assignment due tomorrow', '2026-12-22', ''],
    ['CAT 1 5/3/27 9:30', '2027-03-05', '09:30'],
    ['Lab exam Feb 14, 2027 12 pm', '2027-02-14', '12:00'],
  ]) {
    const row = parseLine(line, today);
    assert.equal(row.date, date, line);
    assert.equal(row.time, time);
  }
  for (const line of [
    'quiz 31 Feb',
    'quiz 29/02/2027',
    'exam tomorrow at 25:00',
    'exam TBD',
    'quiz 1 March and exam 2 March',
  ])
    assert.ok(parseLine(line, today).error, line);
  const moved = parseLine('Move Algorithms exam to 15 March', today, [exam]);
  assert.equal(moved.id, exam.id);
  assert.equal(moved.date, '2027-03-15');
  assert.equal(moved.time, '14:00');
  assert.ok(parseLine('Move Algorithms exam to 15 March', today, [exam, exam]).error);
});
test('local morning, timed events, hydration, tasks and finished work', () => {
  assert.equal(clockAt(new Date('2027-03-10T22:00Z'), 'Asia/Kolkata'), '2027-03-11T03:30');
  assert.equal(alertsAt(plan, defaults, '2027-03-11T09:10').length, 1);
  assert.equal(alertsAt(plan, defaults, '2027-03-12T13:00').length, 1);
  assert.equal(alertsAt(plan, defaults, '2027-03-12T14:00').length, 0);
  const task = { id: 't', scope: 'day', date: '2027-03-12', title: 'Read' };
  const copy = { ...plan, tasks: [task], due: [{ ...exam, done: today }] };
  assert.equal(alertsAt(copy, defaults, '2027-03-12T13:00').length, 0);
  const prefs = { ...defaults, water: 2 };
  assert.equal(alertsAt(copy, prefs, '2027-03-12T09:00').length, 2);
  copy.health = { '2027-03-12': { water: 2 } };
  assert.equal(alertsAt(copy, prefs, '2027-03-12T09:00').length, 1);
  assert.equal(alertsAt(copy, prefs, '2027-03-12T21:00').length, 0);
});
test('calendar snapshot includes alert times and escapes user text', () => {
  const ics = calendarFile({ ...plan, due: [{ ...exam, title: 'A;B, C\nX' }] }, defaults, today);
  assert.ok(ics.includes('SUMMARY:A\\;B\\, C\\nX'));
  assert.ok(ics.includes('DTSTART:20270312T140000'));
  assert.ok(ics.includes('TRIGGER:-P1D'));
  assert.ok(ics.includes('TRIGGER:-PT1H'));
  assert.equal(calendarFile(plan, defaults, '2028-01-01'), '');
});
test('scheduled push sends once, retries failures and removes expired subscriptions', async () => {
  const device = {
    id: '1',
    user_id: 'u',
    zone: 'Asia/Kolkata',
    prefs: defaults,
    sent: [],
    version: 0,
    subscription: { endpoint: 'https://fcm.googleapis.com/example' },
  };
  const now = new Date('2027-03-12T07:30Z');
  let sent = 0,
    deleted = false;
  const db = async (path, method, body) => {
    if (path.startsWith('plans?')) return [plan];
    if (method === 'DELETE') deleted = true;
    if (body) Object.assign(device, body);
    return [device];
  };
  const run = (send) => deliver({ ...device }, db, send, now);
  await assert.rejects(
    run(async () => {
      throw Error('retry');
    }),
  );
  assert.deepEqual(device.sent, []);
  await run(async () => sent++);
  await run(async () => sent++);
  assert.equal(sent, 1);
  device.sent = [];
  await run(async () => {
    throw { statusCode: 410 };
  });
  assert.equal(deleted, true);
  device.subscription.endpoint = 'https://example.org';
  await run(async () => sent++);
  assert.equal(sent, 1);
});

import { merge3 } from '../js/merge.js';
test('two equal pours on different devices count separately, re-sync is idempotent', () => {
  const a = { water: 0.25, waterPours: { first: 250 } };
  const b = { water: 0.25, waterPours: { second: 250 } };
  const both = merge3(undefined, a, b);
  assert.equal(both.water, 0.5);
  assert.equal(merge3(undefined, both, a).water, 0.5);
  const left = { water: 0.75, waterPours: { ...both.waterPours, left: 250 } };
  const right = { water: 0.75, waterPours: { ...both.waterPours, right: 250 } };
  assert.equal(merge3(both, left, right).water, 1);
});
test('untimed exam periods include the last day and keep a morning reminder', () => {
  const ics = calendarFile({ ...plan, due: [{ ...exam, time: '', end: '2027-03-15' }] }, defaults, today);
  assert.ok(ics.includes('DTEND;VALUE=DATE:20270316'));
  assert.ok(ics.includes('TRIGGER:PT9H'));
});
