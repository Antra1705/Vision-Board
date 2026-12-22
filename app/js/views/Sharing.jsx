import React from 'react';
import { Cloud } from '../cloud.js';
import { CLOUD } from '../config.js';
import { openForm, toast } from '../ui.jsx';
import { titleField } from './Records.jsx';
const rpc = (name, body) => Cloud.api('/rest/v1/rpc/' + name, { method: 'POST', body });
export function Shared() {
  const [pair, set] = React.useState({}),
    [busy, wait] = React.useState(false),
    [error, fail] = React.useState('');
  const me = Cloud.session()?.user.id;
  async function run(op, item = null, dream = null) {
    wait(true);
    fail('');
    try {
      const data = await rpc('couple', { op, item, dream });
      if (me === Cloud.session()?.user.id) set(data);
    } catch {
      fail('Could not update the list. Check your connection, database setup and invitation.');
    } finally {
      wait(false);
    }
  }
  React.useEffect(() => {
    if (me) run('read');
  }, [me]);
  return (
    <details className="card studio">
      <summary>Our shared bucket list</summary>
      <p>
        Only dreams you add here are shared. Both people can edit this list or delete it for both accounts.
        Deleting either account removes the shared list.
      </p>
      {!me ? (
        <a href="#settings" className="link">
          Set up separate synced accounts first
        </a>
      ) : (
        <fieldset className="stack" disabled={busy}>
          {error && <p role="alert">{error}</p>}
          {!pair.items ? (
            <>
              <button className="btn" onClick={() => run('create')}>
                Create invitation
              </button>
              <button
                className="link"
                onClick={() =>
                  openForm({
                    title: 'Join shared list',
                    fields: [titleField('Private invitation code')],
                    save: (o) => run('join', o.title),
                  })
                }
              >
                Join with code
              </button>
            </>
          ) : (
            <>
              {!pair.joined && (
                <>
                  <p>Share this single-use code privately. It expires after 24 hours.</p>
                  <code>{pair.invite || 'Expired'}</code>
                  <button className="link" onClick={() => run('renew')}>
                    Replace code
                  </button>
                </>
              )}
              {pair.items.map((x) => (
                <div key={x.id} className="row between">
                  <label className="chk">
                    <input type="checkbox" checked={x.done} onChange={() => run('toggle', x.id)} />
                    {x.title}
                  </label>
                  <button
                    className="link"
                    onClick={() => {
                      if (confirm('Remove this shared dream for both people?')) run('remove', x.id);
                    }}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                className="btn"
                onClick={() =>
                  openForm({
                    title: 'Shared dream',
                    fields: [titleField('Visible to both accounts')],
                    save: (o) => run('add', null, o.title),
                  })
                }
              >
                Add shared dream
              </button>
              <button
                className="link"
                onClick={() => {
                  if (confirm('Delete this shared list for both people?')) run('leave');
                }}
              >
                Delete shared list
              </button>
            </>
          )}
          <button className="link" onClick={() => run('read')}>
            Refresh
          </button>
        </fieldset>
      )}
    </details>
  );
}
export function Widget() {
  const [setup, set] = React.useState('');
  async function change(enable) {
    try {
      const token = await rpc('widget_access', {
        zone_name: enable ? Intl.DateTimeFormat().resolvedOptions().timeZone : null,
      });
      set(
        enable
          ? JSON.stringify({ token, url: CLOUD.url, key: CLOUD.key, home: location.href.split('#')[0] })
          : '',
      );
      toast(enable ? 'New widget key created' : 'Widget access revoked');
    } catch {
      toast('Check the account connection and database setup.');
    }
  }
  return (
    <details className="card studio">
      <summary>iPhone Home Screen widget</summary>
      <div className="stack">
        <p>
          Shows water, daily progress and the next two college deadlines. Anyone with the setup text can read
          these values until revoked.
        </p>
        <a className="link" href="Bloom.js" download>
          Download Bloom.js for Scriptable
        </a>
        <p>
          Install Scriptable on iPhone, add the script, run it once with your setup text, then choose Bloom in
          a medium Scriptable widget.
        </p>
        {Cloud.session() ? (
          <>
            <button className="btn" onClick={() => change(true)}>
              Create or replace widget key
            </button>
            {setup && (
              <label className="f">
                Private setup text
                <textarea value={setup} readOnly onFocus={(e) => e.target.select()} />
              </label>
            )}
            <button className="link" onClick={() => change(false)}>
              Revoke widget access
            </button>
          </>
        ) : (
          <p>Connect a synced account to enable the feed.</p>
        )}
      </div>
    </details>
  );
}
