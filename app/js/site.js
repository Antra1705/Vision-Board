// Private Sites owns the login cookies. Only remember the site-local account ID
// to keep the offline cache and writes associated with the right signed-in user.
export const hosted = document.documentElement.dataset.host === 'sites';
export const signInPath = '/signin-with-chatgpt?return_to=/';

export async function siteSession() {
  const saved = JSON.parse(localStorage.getItem('bloom.session') || 'null');
  let response;
  try {
    response = await fetch('/api/session', {
      cache: 'no-store',
      redirect: 'manual',
      signal: AbortSignal.timeout(12000),
    });
  } catch (error) {
    if (saved?.user?.id && !navigator.onLine) return;
    throw error;
  }
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json'))
    throw new Error('Sign in to open Bloom.');
  const session = await response.json();
  if (!session?.user?.id) throw new Error('Your account could not be verified.');
  const sync = JSON.parse(localStorage.getItem('bloom.sync') || 'null');
  if ((saved && saved.user.id !== session.user.id) || (sync?.owner && sync.owner !== session.user.id))
    throw new Error(
      'This device has a planner for a different account. Sign back in with the original account.',
    );
  localStorage.setItem('bloom.session', JSON.stringify(session));
  if (!sync?.owner) localStorage.setItem('bloom.sync', JSON.stringify({ owner: session.user.id, rev: 0 }));
}

export async function siteRequest(path, options, user) {
  const target = new URL(path, location.origin);
  if (!['/rest/v1/plans', '/rest/v1/photos'].includes(target.pathname))
    throw new Error('Unsupported sync request');
  const kind = target.pathname.split('/').pop();
  const params = new URLSearchParams();
  for (const k of ['select', 'rev', 'id']) {
    const value = target.searchParams.get(k);
    if (value) params.set(k, value.replace(/^eq\./, ''));
  }
  const r = await fetch('/api/' + kind + '?' + params, {
    method: options.method || 'GET',
    cache: 'no-store',
    redirect: 'manual',
    headers: { 'X-Bloom-Account': user.id, 'Content-Type': 'application/json' },
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: AbortSignal.timeout(25000),
  });
  if (
    r.status === 401 ||
    r.status === 403 ||
    r.type === 'opaqueredirect' ||
    !r.headers.get('content-type')?.includes('application/json')
  )
    throw Object.assign(new Error('Sign in again to sync.'), { expired: true });
  const data = await r.json();
  if (!r.ok)
    throw Object.assign(new Error(data.message || 'Sync failed'), { status: r.status, code: data.code });
  return data;
}
