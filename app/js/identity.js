import { getSettings, oauthLogin, requestPasswordRecovery, signup } from '@netlify/identity';

// Local builds and deployments without Identity retain their original Supabase auth.
let available;
export function providers() {
  if (!available)
    available = discover().then((methods) => {
      if (!methods.email && !methods.google) available = null;
      return methods;
    });
  return available;
}
async function discover() {
  if (location.protocol !== 'https:' && location.hostname !== '127.0.0.1') return {};
  try {
    const settings = await Promise.race([
      getSettings(),
      new Promise((_, reject) => setTimeout(reject, 4500)),
    ]);
    if (settings.autoconfirm !== false || settings.disableSignup !== false) return {};
    return {
      email: settings.providers.email !== false,
      google: settings.providers.google === true,
    };
  } catch {
    return {};
  }
}

export function googleLogin() {
  // Prevent unsolicited bearer-token links from signing a device into another account.
  sessionStorage.setItem('bloom.google', String(Date.now()));
  try {
    oauthLogin('google');
  } catch (error) {
    // oauthLogin navigates, then throws to stop the caller continuing.
    if (error.message !== 'Redirecting to OAuth provider') {
      sessionStorage.removeItem('bloom.google');
      throw error;
    }
  }
}

export async function sendVerification(email) {
  // Passwords belong only to Supabase. Create the mail profile with a random
  // secret and let the user choose their Bloom password after opening the link.
  try {
    await signup(email, crypto.randomUUID() + 'a1!');
  } catch (error) {
    if (
      !/already (?:been )?(registered|exists|signed up)|already.*(email|account)|user exists/i.test(
        error.message,
      )
    )
      throw error;
    await requestPasswordRecovery(email);
  }
}

export async function exchange(type, token) {
  const response = await fetch('/.netlify/functions/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type, token }),
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(25000),
  });
  if (response.status === 409)
    throw new Error('Finish verifying your email with Forgot password first, then try Google again.');
  if (response.status === 429) throw new Error('Too many attempts. Try again in a minute.');
  if (!response.ok)
    throw new Error(
      response.status >= 500
        ? 'Sign-in is temporarily unavailable. Please try again.'
        : 'This sign-in link is invalid or expired. Start again in Bloom.',
    );
  return response.json();
}

export async function fromIdentityLink(hash) {
  if (hash.has('confirmation_token')) return exchange('signup', hash.get('confirmation_token'));
  if (hash.has('recovery_token')) return exchange('recovery', hash.get('recovery_token'));
  const started = Number(sessionStorage.getItem('bloom.google'));
  sessionStorage.removeItem('bloom.google');
  if (!started || Date.now() - started > 15 * 60 * 1000 || Date.now() < started)
    throw new Error('Start Google sign-in from Bloom on this device.');
  return exchange('google', hash.get('access_token'));
}
