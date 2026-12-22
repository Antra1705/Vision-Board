import React from 'react';
import { openSheet, showDialog, $ } from './ui.jsx';
import { icon } from './illustrations.jsx';
import { Cloud } from './cloud.js';
import { CLOUD } from './config.js';
import { S } from './store.js';

function field(id, label, type, autoComplete) {
  return (
    <div className="f">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        required
        inputMode={type === 'email' ? 'email' : undefined}
        autoCapitalize="none"
        minLength={type === 'password' ? 8 : undefined}
      />
    </div>
  );
}

export function accountForm(mode, providers) {
  if (!Cloud.on())
    return openSheet(
      <>
        <h2 style={{ marginBottom: '10px' }}>Accounts are not connected yet</h2>
        <p className="soft">
          This copy of Bloom needs a free database first. The steps are in the file "Set up accounts and
          phones". Until then, everything is saved on this device.
        </p>
      </>,
    );
  const join = mode === 'join',
    reset = mode === 'reset',
    d = $('#dlg');
  const verify = providers.email && (join || reset);
  const action = verify || reset ? 'Send link' : join ? 'Create account' : 'Log in';
  showDialog(
    <form noValidate>
      <h2>{join ? 'Create your account' : reset ? 'Reset your password' : 'Log in'}</h2>
      <button type="button" className="ib dlg-x" aria-label="Close">
        {icon('x')}
      </button>
      <p className="soft">
        {reset
          ? 'Open the link in your inbox to choose a new Bloom password.'
          : S
            ? 'Sync this planner across your devices.'
            : 'Use the same email on your phone and computer to open your private planner.'}
      </p>
      {!reset && providers.google && (
        <>
          <button type="button" className="btn ghost" id="au-google">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.94a5.08 5.08 0 0 1-2.2 3.33v2.77h3.57c2.09-1.92 3.29-4.75 3.29-8.11Z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.31-2.65l-3.57-2.77c-.99.66-2.25 1.05-3.74 1.05-2.87 0-5.3-1.94-6.17-4.55H2.14v2.84A11.04 11.04 0 0 0 12 23Z"
              />
              <path fill="#FBBC05" d="M5.83 14.08a6.6 6.6 0 0 1 0-4.16V7.08H2.14a11.02 11.02 0 0 0 0 9.84Z" />
              <path
                fill="#EA4335"
                d="M12 5.37c1.62 0 3.07.56 4.21 1.64l3.15-3.16A10.61 10.61 0 0 0 12 1 11.04 11.04 0 0 0 2.14 7.08l3.69 2.84C6.7 7.31 9.13 5.37 12 5.37Z"
              />
            </svg>
            Continue with Google
          </button>
          <span className="soft sm" style={{ textAlign: 'center' }}>
            or use email
          </span>
        </>
      )}
      {field('au-email', 'Email', 'email', 'username')}
      {verify && join && (
        <p className="soft sm">
          We’ll email you a link. Open it to verify your address and set your password.
        </p>
      )}
      {!reset && !verify && (
        <>
          {field(
            'au-pass',
            join ? 'Password, at least 8 characters' : 'Password',
            'password',
            join ? 'new-password' : 'current-password',
          )}
          <div className="acts">
            <label className="chk soft sm" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="checkbox"
                id="au-see"
                style={{ accentColor: 'var(--acc)', width: 18, height: 18 }}
              />
              Show password
            </label>
            {!join && (providers.email || CLOUD.emails) && (
              <button type="button" className="link sm" id="au-lost" style={{ marginLeft: 'auto' }}>
                Forgot password?
              </button>
            )}
          </div>
        </>
      )}
      {join && (
        <p className="soft sm">
          {!providers.email && !CLOUD.emails && 'Keep your password safe. Email resets are unavailable. '}
          Other users can’t see your planner. The database administrator can access stored data.
        </p>
      )}
      <p className="err" role="alert" id="au-err"></p>
      <div className="foot">
        <button type="button" className="link" style={{ marginRight: 'auto' }} id="au-swap">
          {join ? 'I have an account' : reset ? 'Back to login' : 'Create an account'}
        </button>
        <button className="btn">{action}</button>
      </div>
    </form>,
  );
  return { join, reset, verify, action, d };
}

export function checkEmail(email) {
  openSheet(
    <>
      <h2>Check your inbox</h2>
      <p style={{ overflowWrap: 'anywhere', margin: '16px 0' }}>
        Open the link sent to <strong>{email}</strong> to choose your Bloom password. Check your spam folder
        if it hasn’t arrived.
      </p>
      <p className="soft">
        If the link opens in a different browser, return here and log in with your new password.
      </p>
      <button
        className="btn"
        style={{ marginTop: 20 }}
        onClick={() => {
          $('#dlg').close();
          Cloud.form('login');
        }}
      >
        Back to login
      </button>
    </>,
  );
}

// Keep the returned session in memory until the person accepts this address.
// A pasted callback must not upload this device's data or replace its current login.
export function finishLogin(session, passwordRequired, accept) {
  const d = $('#dlg');
  showDialog(
    <form noValidate>
      <h2>{passwordRequired ? 'Choose your Bloom password' : 'Continue to Bloom'}</h2>
      <button type="button" className="ib dlg-x" aria-label="Close" onClick={() => d.close()}>
        {icon('x')}
      </button>
      <p style={{ overflowWrap: 'anywhere' }}>
        You’re signing in as <strong>{session.user.email}</strong>.
      </p>
      {S && !Cloud.meta().owner && (
        <p className="soft">Continue only if you want to sync this device’s planner with this account.</p>
      )}
      {passwordRequired && field('au-new', 'New password, at least 8 characters', 'password', 'new-password')}
      <p className="err" role="alert" id="au-err" />
      <div className="foot">
        <button type="button" className="btn ghost" onClick={() => d.close()}>
          Cancel
        </button>
        <button className="btn">{passwordRequired ? 'Save and log in' : 'Continue'}</button>
      </div>
    </form>,
  );
  const form = $('form', d);
  form.onsubmit = async (event) => {
    event.preventDefault();
    const err = $('#au-err', d),
      save = $('.foot .btn:last-child', d);
    const password = $('#au-new', d)?.value;
    if (passwordRequired && password.length < 8) return void (err.textContent = 'Use at least 8 characters.');
    save.disabled = true;
    try {
      if (passwordRequired)
        await Cloud.call('/auth/v1/user', {
          method: 'PUT',
          token: session.access_token,
          body: { password },
        });
      if (d.open && form.isConnected) await accept();
    } catch (error) {
      err.textContent = Cloud.why(error);
      save.disabled = false;
    }
  };
  d.showModal();
}
