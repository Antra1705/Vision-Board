import { Widget } from './Sharing.jsx';
import React from 'react';
import { ReminderSettings } from '../Reminders.jsx';
import { S, D } from '../store.js';
import { items, at, headBar, btn } from '../widgets.jsx';
import { Cloud } from '../cloud.js';
import { TINTS, FONTS } from '../look.js';
import { pageName } from './navigation.jsx';
import { cur } from '../ui.jsx';
import { TX } from './Money.jsx';
const swatch = (c) => c || '#e07f9a';
function SettingsPage() {
  const s = S.settings,
    p = S.profile,
    seg = (act, l, v) => (
      <div className="seg">
        {items(
          l.map(([k, n]) => (
            <button type="button" aria-pressed={v === k} {...at(act, k)}>
              {n}
            </button>
          )),
        )}
      </div>
    ),
    part = (l, h) => (
      <div>
        <p className="soft sm" style={{ marginBottom: '6px' }}>
          {l}
        </p>
        {h}
      </div>
    ),
    me = Cloud.session(),
    own = s.tint && !TINTS.some((x) => x[0] === s.tint),
    standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return (
    <>
      {headBar(pageName('settings'), 'Everything here is yours to change.')}
      <div className="stack gap-l">
        {!Cloud.hosted && <Widget key={Cloud.session()?.user.id || 'local'} />}
        <section className="card">
          <h2>Your account</h2>
          {me ? (
            <>
              <p>
                {Cloud.hosted && 'ChatGPT · '}
                {me.user.email || ''}
              </p>
              <p className="soft" style={{ marginBottom: '14px' }}>
                <span className="cloud" data-cloud={Cloud.state}>
                  {Cloud.SAY[Cloud.state]}
                </span>
              </p>
              <div className="acts">
                {Cloud.state === 'expired'
                  ? btn('Log in again', 'account', '', 'login')
                  : btn('Sync now', 'syncCloud')}
                {!Cloud.hosted && btn('Change password', 'newPassword', 'ghost')}
                {btn('Log out', 'logout', 'ghost')}
                {!Cloud.hosted && btn('Delete account', 'leave', 'danger')}
              </div>
            </>
          ) : (
            <>
              <p className="soft" style={{ marginBottom: '14px' }}>
                Save everything here to an account, and it will be the same on your phone and computer.
              </p>
              <div className="acts">
                {btn('Create account', 'account', '', 'join')}
                {btn('Log in', 'account', 'ghost', 'login')}
              </div>
            </>
          )}
        </section>
        <section className="card">
          <ReminderSettings />
        </section>
        {standalone ? (
          ''
        ) : (
          <section className="card">
            <h2>Put it on your phone</h2>
            <p className="soft" style={{ marginBottom: '14px' }}>
              Works like an app on iPhone, Android and computers, with its own icon.
            </p>
            {btn('Install the app', 'install')}
          </section>
        )}
        <section className="card">
          <h2>Look</h2>
          {s.seasons && (
            <p className="soft sm">
              Seasonal colours are active. <a href="#garden">Manage in Garden</a>
            </p>
          )}
          <div className="stack" style={{ gap: '20px' }}>
            {part(
              'Colour',
              <div className="tints">
                {items(
                  TINTS.map(([k, n]) => (
                    <button type="button" aria-pressed={s.tint === k} {...at('tint', k)}>
                      <i style={{ background: swatch(k) }}></i>
                      {n}
                    </button>
                  )),
                )}
                <label className={own ? 'on' : ''}>
                  <input
                    type="color"
                    key={s.tint}
                    defaultValue={own ? s.tint : '#d9708d'}
                    data-tint=""
                    aria-label="Choose your own colour"
                  />
                  Your own
                </label>
              </div>,
            )}
            <div className="row wrap" style={{ gap: '18px 28px', alignItems: 'flex-start' }}>
              {part(
                'Light or dark',
                seg(
                  'mode',
                  [
                    ['auto', 'Match my device'],
                    ['light', 'Light'],
                    ['dark', 'Dark'],
                  ],
                  s.mode,
                ),
              )}
              {part(
                'Headings',
                seg(
                  'font',
                  Object.entries(FONTS).map(([k, f]) => [k, f[0]]),
                  s.font,
                ),
              )}
            </div>
            {part(
              'What drifts past',
              seg(
                'scene',
                [
                  ['petals', 'Petals'],
                  ['leaves', 'Leaves'],
                  ['stars', 'Stars'],
                  ['snow', 'Snow'],
                  ['bubbles', 'Bubbles'],
                  ['off', 'Nothing'],
                ],
                s.scene,
              ),
            )}
            {part(
              'Moving sky and hills',
              seg(
                'sky',
                [
                  ['on', 'On'],
                  ['off', 'Off'],
                ],
                s.sky ? 'on' : 'off',
              ),
            )}
          </div>
        </section>
        <div className="half">
          <section className="card">
            <h2>You and your year</h2>
            <p>
              {p.name || 'No name yet'}
              {p.word ? `, ${p.word}` : ''}
            </p>
            <p className="soft" style={{ marginBottom: '14px' }}>
              {D.fmt(p.start, { day: 'numeric', month: 'long', year: 'numeric' })} to{' '}
              {D.fmt(p.end, { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <div className="acts">
              {btn('Edit', 'editProfile', 'ghost')}
              {btn(s.classes ? 'Hide my classes' : 'Show my classes', 'toggleClasses', 'ghost')}
            </div>
          </section>
          <section className="card">
            <h2>Make it yours</h2>
            <div className="list">
              {items(
                [
                  ['Pages', 'Rename, hide or move them', 'editPages'],
                  ['Home', 'Choose the cards you see', 'editHome'],
                  ['Health', 'Choose what to track', 'editTrackers'],
                  ['Journal', 'Your own pages and questions', 'editJournals'],
                  ['Goal areas', s.areas.join(', '), 'editAreas'],
                  ['Money', `${cur()}, ${TX.home}`, 'editMoney'],
                  ['My phone', s.phone === 'android' ? 'Android' : 'iPhone', 'editPhone'],
                ].map(([a, b, k]) => (
                  <div className="item">
                    <div className="grow t">
                      {a}
                      <span className="s">{b}</span>
                    </div>
                    {btn('Change', k, 'ghost small')}
                  </div>
                )),
              )}
            </div>
          </section>
        </div>
        <section className="card">
          <h2>Backup</h2>
          <p className="soft" style={{ marginBottom: '14px' }}>
            {me
              ? 'Your account keeps your planner safe. A backup is an extra copy that belongs only to you.'
              : 'Your data lives in this browser. Clearing browser data deletes it, so download a backup every couple of weeks.'}
            {s.lastBackup ? ` Last backup: ${D.fmt(s.lastBackup, { day: 'numeric', month: 'long' })}.` : ''}
          </p>
          <div className="acts">
            {btn('Download backup', 'backup')}
            {btn('Restore from file', 'restore', 'ghost')}
          </div>
        </section>
        {me ? (
          ''
        ) : (
          <section className="card">
            <h2>Start over</h2>
            <p className="soft" style={{ marginBottom: '10px' }}>
              Deletes everything in this browser, including photos.
            </p>
            {btn('Delete all my data', 'wipe', 'danger')}
          </section>
        )}
      </div>
    </>
  );
}

export { SettingsPage };
