// Only exchange proof issued by this deployment. The browser never supplies an email,
// a database user ID, a redirect URL or a server key.
import { admin } from '@netlify/identity';

const reply = (status, body = {}) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });

async function request(url, headers, body, method = body ? 'POST' : 'GET') {
  const result = await fetch(url, {
    method,
    redirect: 'error',
    signal: AbortSignal.timeout(8000),
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!result.ok)
    throw Object.assign(new Error('Authentication failed'), {
      status: result.status,
    });
  return result.status === 204 ? {} : result.json();
}

async function verifiedIdentity(origin, type, token) {
  const base = origin + '/.netlify/identity';
  const settings = await request(base + '/settings', {});
  // A deployment with automatic email confirmation cannot prove mailbox ownership.
  if (settings.autoconfirm !== false || settings.disable_signup !== false) return null;
  let access;
  if (type === 'google' && settings.external?.google === true) access = token;
  else if (type === 'signup' || type === 'recovery') {
    // Redeem the one-time code here. A password session at the mail provider
    // must never stand in for possession of the inbox.
    const verified = await request(base + '/verify', {}, { type, token });
    access = verified.access_token;
  }
  if (!access) return null;
  const user = await request(base + '/user', {
    Authorization: 'Bearer ' + access,
  });
  if (!user.id || !user.confirmed_at || !user.email || user.new_email) return null;
  // Netlify retains the original provider on accounts created by email, even
  // when the user subsequently chooses Google. Trust those profiles only
  // after the inbox was verified by Bloom and the initial password discarded.
  const provider = user.app_metadata?.provider;
  if (!['google', 'email'].includes(provider)) return null;
  if (type !== 'google' && provider === 'email')
    await request(
      base + '/user',
      { Authorization: 'Bearer ' + access },
      { password: crypto.randomUUID() + 'A1!' },
      'PUT',
    );
  return user;
}

async function openPlanner(identity, type, base, headers, publicKey) {
  const email = identity.email.trim().toLowerCase();
  // Supabase reuses the existing UUID for this address. generate_link does not
  // send mail. The one-use hash stays entirely inside this function.
  const link = await request(base + '/admin/generate_link', headers, {
    type: 'magiclink',
    email,
  });
  if (!link.hashed_token || !link.id || link.email?.toLowerCase() !== email) return reply(403);
  if (
    type === 'google' &&
    identity.app_metadata.provider === 'email' &&
    link.app_metadata?.bloom_identity !== identity.id
  )
    return reply(409);
  const session = await request(
    base + '/verify',
    { apikey: publicKey },
    {
      type: 'email',
      token_hash: link.hashed_token,
    },
  );
  const { user, access_token, refresh_token, expires_in } = session;
  if (
    !access_token ||
    !refresh_token ||
    !user?.email_confirmed_at ||
    user.id !== link.id ||
    user.email?.toLowerCase() !== email
  )
    return reply(403);
  // Only admins can write app_metadata. Keep the ID so account deletion can
  // also remove the verification profile after a later password login.
  if (user.app_metadata?.bloom_identity !== identity.id)
    await request(
      base + '/admin/users/' + encodeURIComponent(user.id),
      headers,
      { app_metadata: { bloom_identity: identity.id } },
      'PUT',
    );
  return reply(200, {
    access_token,
    refresh_token,
    expires_in,
    user: { id: user.id, email },
  });
}

async function removeIdentity(base, publicKey, token) {
  const user = await request(base + '/user', {
    apikey: publicKey,
    Authorization: 'Bearer ' + token,
  });
  const id = user.app_metadata?.bloom_identity;
  if (!user.email_confirmed_at || !user.email) return reply(403);
  if (id) {
    try {
      const profile = await admin.getUser(id);
      if (profile.email?.toLowerCase() !== user.email.toLowerCase()) return reply(403);
      await admin.deleteUser(id);
    } catch (error) {
      if (error.status !== 404) throw error;
    }
  }
  return reply(200);
}

export default async function session(req) {
  const {
    URL: site,
    BLOOM_SUPABASE_URL: db,
    BLOOM_SERVICE_KEY: key,
    BLOOM_PUBLISHABLE_KEY: publicKey,
  } = process.env;
  if (!site || !db || !key || !publicKey) return reply(503);
  const origin = new URL(site).origin;
  if (req.method !== 'POST') return reply(405);
  if (req.headers.get('origin') !== origin || new URL(req.url).origin !== origin) return reply(403);
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply(415);
  const { type, token } = (await req.json().catch(() => null)) || {};
  if (typeof token !== 'string' || !token || token.length > 8192 || /\s/.test(token)) return reply(400);
  const base = db.replace(/\/$/, '') + '/auth/v1';
  try {
    if (type === 'remove') return await removeIdentity(base, publicKey, token);
    if (!['google', 'signup', 'recovery'].includes(type)) return reply(400);
    const identity = await verifiedIdentity(origin, type, token);
    if (!identity) return reply(403);
    return await openPlanner(identity, type, base, { apikey: key }, publicKey);
  } catch (error) {
    if (error.status === 429) return reply(429);
    return reply(error.status >= 400 && error.status < 500 ? 401 : 503);
  }
}

export const config = {
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
