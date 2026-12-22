import test from 'node:test';
import assert from 'node:assert/strict';
import session from '../netlify/functions/session.mjs';

const origin = 'https://planner.example.org';
const db = 'https://sample.supabase.co';
const email = 'one@example.org';
const profile = { id: 'external', email, confirmed_at: '2026-01-01', app_metadata: { provider: 'google' } };
const user = { id: 'planner', email, email_confirmed_at: '2026-01-01' };
const settings = { external: { google: true, email: true }, autoconfirm: false, disable_signup: false };
Object.assign(process.env, {
  URL: origin,
  BLOOM_SUPABASE_URL: db,
  BLOOM_PUBLISHABLE_KEY: 'public',
  BLOOM_SERVICE_KEY: 'private',
});

function login(type, options = {}) {
  return session(
    new Request(origin + '/.netlify/functions/session', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ type, token: 'test-proof', email: 'ignored@example.org' }),
      ...options,
    }),
  );
}

function services(t, overrides = {}) {
  const calls = [];
  const responses = {
    '/.netlify/identity/settings': settings,
    '/.netlify/identity/verify': { access_token: 'verified' },
    '/.netlify/identity/user': profile,
    '/auth/v1/admin/generate_link': { ...user, hashed_token: 'private-code' },
    '/auth/v1/verify': { user, access_token: 'session', refresh_token: 'refresh', expires_in: 3600 },
    '/auth/v1/admin/users/planner': user,
    ...overrides,
  };
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const { pathname, origin: host } = new URL(url);
    assert.equal(host, pathname.startsWith('/auth/') ? db : origin);
    assert.equal(options.redirect, 'error');
    calls.push({
      path: pathname,
      method: options.method,
      headers: options.headers,
      body: options.body && JSON.parse(options.body),
    });
    const data = responses[pathname];
    if (!data) return Response.json({}, { status: 401 });
    return Response.json(data);
  });
  return calls;
}

test('Google opens only the verified address and keeps the admin link on the server', async (t) => {
  const calls = services(t);
  const res = await login('google');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('cache-control'), /no-store/);
  assert.deepEqual(await res.json(), {
    access_token: 'session',
    refresh_token: 'refresh',
    expires_in: 3600,
    user: { id: user.id, email },
  });
  assert.equal(calls[1].headers.Authorization, 'Bearer test-proof');
  assert.deepEqual(calls[2].body, { type: 'magiclink', email });
  assert.equal(calls[2].headers.apikey, 'private');
  assert.equal(calls[3].headers.apikey, 'public');
  assert.deepEqual(calls[3].body, { type: 'email', token_hash: 'private-code' });
  assert.deepEqual(calls[4].body, { app_metadata: { bloom_identity: profile.id } });
});

test('email verification and recovery both redeem one-time codes before issuing planner sessions', async (t) => {
  const calls = services(t, {
    '/.netlify/identity/user': { ...profile, app_metadata: { provider: 'email' } },
  });
  for (const type of ['signup', 'recovery']) {
    calls.length = 0;
    assert.equal((await login(type)).status, 200);
    assert.deepEqual(calls[1].body, { type, token: 'test-proof' });
    assert.equal(calls[2].headers.Authorization, 'Bearer verified');
    assert.equal(calls[3].method, 'PUT');
    assert.ok(calls[3].body.password.length >= 32);
  }
});

test('reject unknown requests, missing origins and invalid proof before contacting Supabase', async (t) => {
  const calls = services(t, { '/.netlify/identity/user': null });
  assert.equal((await login('password')).status, 400);
  assert.equal((await login('google', { headers: { origin: 'https://another.example.org' } })).status, 403);
  assert.equal((await login('remove', { headers: {} })).status, 403);
  assert.equal(calls.length, 0);
  assert.equal((await login('google')).status, 401);
  assert.ok(!calls.some((c) => c.path.startsWith('/auth/')));
});

for (const [name, overrides] of [
  ['unverified address', { '/.netlify/identity/user': { ...profile, confirmed_at: null } }],
  ['disabled Google', { '/.netlify/identity/settings': { ...settings, external: { google: false } } }],
  ['automatic confirmation', { '/.netlify/identity/settings': { ...settings, autoconfirm: true } }],
  ['invalid email proof', { '/.netlify/identity/verify': null }],
  [
    'mismatched database session',
    { '/auth/v1/verify': { user: { ...user, id: 'other' }, access_token: 's', refresh_token: 'r' } },
  ],
  [
    'unlinked password profile',
    { '/.netlify/identity/user': { ...profile, app_metadata: { provider: 'email' } } },
  ],
])
  test('no session for ' + name, async (t) => {
    const calls = services(t, overrides);
    const res = await login(name === 'invalid email proof' ? 'signup' : 'google');
    assert.ok(res.status >= 400);
    assert.deepEqual(await res.json(), {});
    assert.ok(!calls.some((c) => c.method === 'PUT'));
  });

test('an email-first profile can reuse its verified link when logging in with Google', async (t) => {
  services(t, {
    '/.netlify/identity/user': { ...profile, app_metadata: { provider: 'email' } },
    '/auth/v1/admin/generate_link': {
      ...user,
      hashed_token: 'private-code',
      app_metadata: { bloom_identity: profile.id },
    },
  });
  assert.equal((await login('google')).status, 200);
});
