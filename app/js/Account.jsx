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
export function accountForm(mode) {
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
  showDialog(
    <>
      <form noValidate>
        <h2>{join ? 'Create your account' : reset ? 'Reset your password' : 'Log in'}</h2>
        <button type="button" className="ib dlg-x" aria-label="Close">
          {icon('x')}
        </button>
        <p className="soft">
          {join
            ? S
              ? 'Everything you already have here will be saved to your account.'
              : 'Your planner will be the same on your phone and your computer.'
            : reset
              ? "We'll email you a link."
              : S
                ? 'Your planner will sync with this device.'
                : 'Your planner will appear as soon as you log in.'}
        </p>
        {field('au-email', 'Email', 'email', 'username')}
        {reset ? (
          ''
        ) : (
          <>
            {field(
              'au-pass',
              join ? 'Password, at least 8 characters' : 'Password',
              'password',
              join ? 'new-password' : 'current-password',
            )}
            {
              <>
                <label className="chk soft sm" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    id="au-see"
                    style={{ accentColor: 'var(--acc)', width: '18px', height: '18px' }}
                  />
                  Show password
                </label>
              </>
            }
          </>
        )}
        {join ? (
          <>
            <p className="soft sm">
              {CLOUD.emails ? '' : 'There is no password reset yet, so save this password somewhere safe. '}
              Only you can see your planner in Bloom. The person who set up this copy could technically open
              the database behind it.
            </p>
          </>
        ) : (
          ''
        )}
        <p className="err" role="alert" id="au-err"></p>
        <div className="foot">
          {reset ? (
            ''
          ) : (
            <>
              <button type="button" className="link" style={{ marginRight: 'auto' }} id="au-swap">
                {join ? 'I have an account' : 'Create an account'}
              </button>
            </>
          )}
          {!join && !reset && CLOUD.emails ? (
            <>
              <button type="button" className="link" id="au-lost">
                Forgot?
              </button>
            </>
          ) : (
            ''
          )}
          <button className="btn">{join ? 'Create account' : reset ? 'Send link' : 'Log in'}</button>
        </div>
      </form>
    </>,
  );

  return { join, reset, d };
}
