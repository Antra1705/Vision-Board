import React from 'react';
import { find, S, D } from '../store.js';
import { headBar, items, btn, ib, empty } from '../widgets.jsx';
import { pageName, where } from './navigation.jsx';
import { icon } from '../illustrations.jsx';
const jType = (id) =>
  find(S.settings.journals, id) ||
  S.settings.journals[0] || { id: '', n: 'Notes', q: ['What is on your mind?'] };

function JournalPage() {
  const [jQuery, setQuery] = React.useState('');
  const [jTab, setTab] = React.useState('all');
  const l = [...S.journal]
    .filter(
      (j) =>
        (jTab === 'all' || j.type === jTab) &&
        (!jQuery ||
          Object.values(j.f || {})
            .join(' ')
            .toLowerCase()
            .includes(jQuery.toLowerCase())),
    )
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  return (
    <>
      {headBar(
        pageName('journal'),
        'A quiet place for your own words. ' + where(),
        <>
          {items(
            S.settings.journals.map((j, i) =>
              btn(
                <>
                  {!i && icon('plus')}
                  {j.n}
                </>,
                'newEntry',
                i ? 'ghost' : '',
                j.id,
              ),
            ),
          )}
          {ib('edit', 'Change journal pages', 'editJournals')}
        </>,
      )}
      <div className="row wrap between" style={{ marginBottom: '20px' }}>
        <div className="seg">
          {items(
            [['all', 'All'], ...S.settings.journals.map((j) => [j.id, j.n])].map(([k, n]) => (
              <button type="button" aria-pressed={jTab === k} data-act="jTab" onClick={() => setTab(k)}>
                {n}
              </button>
            )),
          )}
        </div>
        <input
          className="in"
          style={{ maxWidth: '240px' }}
          type="search"
          placeholder="Search entries"
          aria-label="Search entries"
          value={jQuery}
          onChange={(e) => setQuery(e.target.value)}
          data-jsearch=""
        />
      </div>
      <div id="jlist" className="stack">
        {jList(l)}
      </div>
    </>
  );
}
const jList = (l) =>
  items(
    l.map((j) => {
      const T = jType(j.type),
        q = j.q || T.q;
      return (
        <article className="card">
          <div className="row between">
            <div>
              <h3>{D.long(j.date)}</h3>
              <span className="soft sm">{T.n}</span>
            </div>
            {ib('edit', 'Edit entry', 'editEntry', j.id)}
          </div>
          {items(
            [...'abcdefghij']
              .filter((k) => (j.f || {})[k])
              .map((k) => (
                <>
                  <p className="soft sm" style={{ marginTop: '10px' }}>
                    {q['abcdefghij'.indexOf(k)] || ''}
                  </p>
                  <p className="pre">{j.f[k]}</p>
                </>
              )),
          )}
        </article>
      );
    }),
  ) ||
  empty(
    S.journal.length ? 'No entries match.' : 'Your first page is waiting.',
    S.journal.length
      ? ''
      : btn('Write something small', 'newEntry', '', (S.settings.journals[0] || {}).id || ''),
  );

export { jType, JournalPage };
