import React from 'react';
import { Cloud } from '../cloud.js';
import { heroArt } from '../illustrations.jsx';
import { btn, link } from '../widgets.jsx';
function Welcome() {
  const me = Cloud.session(),
    waiting = me && Cloud.state !== 'saved',
    on = Cloud.on();
  return (
    <div className="solo">
      {heroArt()}
      <section className="card">
        <h1 tabIndex="-1">Bloom</h1>
        <p style={{ margin: '10px 0 22px' }}>
          {me
            ? waiting
              ? Cloud.state === 'saving'
                ? 'Checking for your saved planner…'
                : 'Could not download your planner. Check your connection or log in again.'
              : `You are logged in as ${me.user.email || ''}. Start a new planner, or open one you already have.`
            : 'A quiet place to plan your year and watch it open.'}
        </p>
        {waiting ? (
          <div className="acts">
            {Cloud.state === 'expired'
              ? btn('Log in again', 'account', '', 'login')
              : btn('Retry sync', 'syncCloud')}
            {btn('Log out', 'logout', 'ghost')}
          </div>
        ) : on && !me ? (
          <>
            <div className="acts">
              {btn('Create account', 'account', '', 'join')}
              {btn('Log in', 'account', 'ghost', 'login')}
            </div>
            <p className="soft sm" style={{ marginTop: '18px' }}>
              Or use it without an account, on this device only: {link('start fresh', 'fresh')} or{' '}
              {link('open a plan file', 'restore')}.
            </p>
          </>
        ) : (
          <div className="acts">
            {btn('Start fresh', 'fresh')}
            {btn('Open my plan or backup', 'restore', 'ghost')}
            {me ? btn('Log out', 'logout', 'danger') : ''}
          </div>
        )}
      </section>
    </div>
  );
}

export { Welcome };
