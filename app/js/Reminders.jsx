import React from 'react';
import { S, D } from './store.js';
import { Cloud } from './cloud.js';
import { CLOUD } from './config.js';
import { toast } from './ui.jsx';
import { alertsAt, defaults, clockAt, calendarFile } from './schedule.js';

const key = 'bloom.reminders';
const get = () => ({ ...defaults, ...Cloud.read(key) });
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const pushReady = () =>
  !!(
    CLOUD.pushKey &&
    Cloud.session() &&
    'PushManager' in window &&
    'serviceWorker' in navigator &&
    location.protocol === 'https:'
  );
async function registration() {
  if (!navigator.serviceWorker || !location.protocol.startsWith('http')) return null;
  return navigator.serviceWorker.getRegistration();
}
async function notify(body, tag, route) {
  const options = { body, tag, data: { route }, icon: 'icons/icon-192.png' };
  const reg = await registration();
  if (reg?.active && reg.showNotification) await reg.showNotification('Bloom', options);
  else {
    const n = new Notification('Bloom', options);
    n.onclick = () => {
      window.focus();
      location.hash = route;
      n.close();
    };
  }
}
async function tick() {
  const prefs = get();
  if (!S || !prefs.enabled || prefs.push || prefs.owner !== (Cloud.session()?.user.id || '')) return;
  const alerts = alertsAt(S, prefs, clockAt(new Date(), zone()));
  const seen = Cloud.read('bloom.notified') || [];
  const fresh = alerts.filter((x) => !seen.includes(x.id));
  if (!fresh.length) return;
  localStorage.setItem('bloom.notified', JSON.stringify([...seen, ...fresh.map((x) => x.id)].slice(-500)));
  const message = fresh.map((x) => x.body).join(' • ');
  toast(message);
  if (prefs.system && window.Notification?.permission === 'granted')
    await notify(message, fresh[0].id, fresh[0].route).catch(() => {});
}
export function startReminders() {
  const check = () => {
    const run = () => tick().catch(() => {});
    if (navigator.locks) navigator.locks.request('bloom-notices', run);
    else run();
  };
  check();
  setInterval(check, 30000);
  document.addEventListener('visibilitychange', check);
}
export async function stopPush() {
  const prefs = get();
  if (!prefs.push) return;
  const reg = await registration();
  const sub = await reg?.pushManager?.getSubscription();
  if (sub) await sub.unsubscribe();
  if (Cloud.session())
    await Cloud.api('/rest/v1/reminder_devices?id=eq.' + encodeURIComponent(prefs.push), {
      method: 'DELETE',
    }).catch(() => {});
}
async function subscribe(prefs) {
  const reg = await registration();
  if (!reg?.active) throw Error('Reload once to finish installing Bloom, then retry.');
  const sub =
    (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: CLOUD.pushKey }));
  const id = get().push || crypto.randomUUID();
  const { water, tasks, lead, academic, hour } = prefs;
  await Cloud.api('/rest/v1/reminder_devices?on_conflict=id', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=minimal',
    body: { id, subscription: sub.toJSON(), zone: zone(), prefs: { water, tasks, lead, academic, hour } },
  });
  return id;
}
export function ReminderSettings() {
  const [prefs, set] = React.useState(get),
    [status, say] = React.useState(''),
    [busy, working] = React.useState(false);
  const patch = (delta) => {
    set({ ...prefs, ...delta });
    say('');
  };
  async function save(mode) {
    working(true);
    try {
      const next = {
        ...prefs,
        enabled: mode !== 'off',
        system: false,
        push: null,
        owner: Cloud.session()?.user.id || '',
      };
      if (mode === 'system') {
        if (!window.Notification || !isSecureContext)
          throw Error(
            'Use the HTTPS site or install it on your Home Screen. You can also choose in-app alerts.',
          );
        if ((await Notification.requestPermission()) !== 'granted')
          throw Error(
            'Notifications are blocked. Allow them in your browser settings or choose in-app alerts.',
          );
        next.system = true;
        if (pushReady()) next.push = await subscribe(next);
      }
      if (!next.push) await stopPush();
      localStorage.setItem(key, JSON.stringify(next));
      set(next);
      say(next.enabled ? 'Reminder settings saved on this device.' : 'Reminders off on this device.');
      if (next.system)
        await notify('Reminders are on for this device.', 'bloom-test', 'settings').catch(() =>
          say('Settings saved. The test notification could not be shown.'),
        );
    } catch (e) {
      say(
        e.status
          ? 'Push setup failed. Check the reminder database setup or choose in-app alerts.'
          : e.message,
      );
    } finally {
      working(false);
    }
  }
  function download() {
    const data = calendarFile(S, prefs, D.today());
    if (!data) return say('No upcoming dates or daily tasks match your choices.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'bloom-reminders.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    say('Import this file into your calendar. Re-export after date changes.');
  }
  const select = (field, label, options) => (
    <label>
      {label}
      <select value={prefs[field]} onChange={(e) => patch({ [field]: Number(e.target.value) })}>
        {options.map(([k, l]) => (
          <option value={k} key={k}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="stack reminders">
      <h2>Reminders</h2>
      <p className="soft sm" role="status">
        {!prefs.enabled
          ? 'Off on this device'
          : prefs.push
            ? 'Background push enabled'
            : prefs.system
              ? 'Device alerts while Bloom is running'
              : 'In-app alerts while Bloom is open'}
      </p>
      <div className="f">
        {[
          ['academic', 'Assignments, projects, quizzes and exams'],
          ['tasks', 'Daily tasks'],
        ].map(([k, l]) => (
          <label className="chk" key={k}>
            <input type="checkbox" checked={prefs[k]} onChange={(e) => patch({ [k]: e.target.checked })} />
            {l}
          </label>
        ))}
      </div>
      <div className="f f2">
        {select('lead', 'Advance notice', [
          [0, 'None'],
          [1, '1 day before'],
          [2, '2 days before'],
          [7, '1 week before'],
        ])}
        {select('hour', 'Morning alert', [
          [7, '7 am'],
          [8, '8 am'],
          [9, '9 am'],
          [10, '10 am'],
        ])}
      </div>
      <div className="f">
        {select('water', 'Water reminders · 9 am to 8 pm', [
          [0, 'Off'],
          [1, 'Hourly'],
          [2, 'Every 2 hours'],
          [3, 'Every 3 hours'],
        ])}
      </div>
      <p className="soft sm">
        Timed items alert one hour before. Other items alert that morning. Water reminders stop at your goal.
      </p>
      <p className="soft sm">
        {pushReady()
          ? 'Device alerts register this device with your account for background push. Titles can appear on the lock screen.'
          : 'Keep Bloom open for live reminders. For alerts while closed, import the calendar file. On iPhone, install the HTTPS site on your Home Screen first.'}
      </p>
      <div className="acts">
        <button disabled={busy} className="btn small" onClick={() => save('system')}>
          Enable device alerts
        </button>
        <button disabled={busy} className="btn ghost small" onClick={() => save('app')}>
          In-app only
        </button>
        {prefs.enabled && (
          <button disabled={busy} className="link" onClick={() => save('off')}>
            Turn off
          </button>
        )}
      </div>
      <div>
        <button className="link" onClick={download}>
          Export calendar alerts (.ics)
        </button>
        <p className="soft sm">A snapshot of selected upcoming dates and tasks. Water stays in Bloom.</p>
      </div>
      {status && (
        <p role="status" className="dialog-note">
          {status}
        </p>
      )}
    </div>
  );
}
