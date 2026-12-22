import * as webpush from 'web-push';
import { alertsAt, clockAt, defaults } from '../../js/schedule.js';

export const config = { schedule: '*/5 * * * *' };
function validEndpoint(value) {
  const u = new URL(value);
  return (
    u.protocol === 'https:' &&
    !u.port &&
    !u.username &&
    !u.password &&
    ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'].includes(u.hostname)
  );
}
export async function deliver(device, db, send, now) {
  const { id, subscription, zone, user_id, prefs, sent, version } = device;
  if (!validEndpoint(subscription.endpoint)) return;
  const today = clockAt(now, zone);
  const rows = await db(
    'plans?user_id=eq.' +
      user_id +
      '&select=due:data->due,tasks:data->tasks,health:data->health,goal:data->settings->waterGoal',
  );
  if (!rows.length) return;
  const plan = rows[0];
  plan.settings = { waterGoal: plan.goal };
  const alerts = alertsAt(plan, { ...defaults, ...prefs }, today).filter((a) => !sent.includes(a.id));
  if (!alerts.length) return;
  const path = 'reminder_devices?id=eq.' + id;
  const claim = await db(path + '&version=eq.' + version, 'PATCH', {
    version: version + 1,
    sent: [...sent, ...alerts.map((a) => a.id)].slice(-500),
  });
  if (!claim.length) return;
  try {
    await send(
      subscription,
      JSON.stringify({
        body: alerts
          .map((a) => a.body)
          .join(' • ')
          .slice(0, 450),
        tag: 'bloom-' + today,
        route: alerts[0].route,
      }),
      { TTL: 1800, timeout: 8000 },
    );
  } catch (error) {
    if ([404, 410].includes(error.statusCode)) await db(path + '&version=eq.' + (version + 1), 'DELETE');
    else {
      await db(path + '&version=eq.' + (version + 1), 'PATCH', { sent, version: version + 2 });
      throw error;
    }
  }
}
export default async function () {
  const {
    BLOOM_SUPABASE_URL: url,
    BLOOM_SERVICE_KEY: key,
    BLOOM_PUSH_PUBLIC: pub,
    BLOOM_PUSH_PRIVATE: secret,
    BLOOM_PUSH_CONTACT: contact,
  } = process.env;
  if (!(url && key && pub && secret && contact)) return;
  webpush.setVapidDetails(contact, pub, secret);
  async function db(path, method = 'GET', body) {
    const res = await fetch(url.replace(/\/$/, '') + '/rest/v1/' + path, {
      method,
      headers: {
        apikey: key,
        ...(key.startsWith('sb_secret_') ? {} : { Authorization: 'Bearer ' + key }),
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw Error('Reminder database error ' + res.status);
    return res.status === 204 ? [] : res.json();
  }
  const devices = await db('reminder_devices?select=*');
  const now = new Date();
  const results = await Promise.allSettled(devices.map((d) => deliver(d, db, webpush.sendNotification, now)));
  const failed = results.filter((x) => x.status === 'rejected').length;
  if (failed) console.warn('Reminder devices needing a retry:', failed);
}
