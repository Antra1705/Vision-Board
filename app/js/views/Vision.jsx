import React from 'react';
import { Calc, S, find, Photos } from '../store.js';
import { blossomIco, pageName } from './navigation.jsx';
import { pct } from '../ui.jsx';
import { at, ib, headBar, btn, items, empty } from '../widgets.jsx';
import { sceneArt, icon } from '../illustrations.jsx';
function pinInside(g, b) {
  const q = Calc.goal(g),
    off = Calc.locked(g) || g.status === 'paused',
    a = g.actions
      .filter((x) => Calc.action(x) < 1)
      .sort((x, y) => ((x.due || '9') < (y.due || '9') ? -1 : 1))[0];
  return (
    <div className="inside">
      {blossomIco(q, off)}
      <p>
        <strong className="num">{pct(q)}% there</strong>
      </p>
      <p className="soft">
        {Calc.locked(g)
          ? 'Still locked. It opens when an earlier goal is achieved.'
          : a
            ? 'Next: ' + a.title
            : g.actions.length
              ? 'Every action is done.'
              : 'Add a first action to begin.'}
      </p>
      <div className="acts" style={{ justifyContent: 'center' }}>
        <a className="btn small" href={`#goal/${g.id}`}>
          Open goal
        </a>
        <button type="button" className="link sm" {...at('peek', b.id)}>
          Close
        </button>
      </div>
    </div>
  );
}
function VisionPage() {
  const p = S.profile,
    shape = ['', 'tall', 'short', '', 'short', 'tall'];
  const pins = S.board.map((b, i) => {
    if (b.quote)
      return (
        <figure className="pin say">
          <p className="quote">{b.title}</p>
          <div className="acts" style={{ justifyContent: 'flex-end' }}>
            {ib('edit', 'Edit this quote', 'editPin', b.id)}
          </div>
        </figure>
      );
    const g = b.goalId && find(S.goals, b.goalId),
      pic =
        b.photo && Photos.url[b.photo] ? <img src={Photos.url[b.photo]} alt={b.title} /> : sceneArt(b.art);
    return (
      <figure className={`pin ${shape[i % 6]}`}>
        {g ? (
          <div className="pic">
            <button
              type="button"
              className="face"
              aria-expanded="false"
              aria-label={`${b.title}, show progress`}
              {...at('peek', b.id)}
            >
              {pic}
            </button>
            {pinInside(g, b)}
          </div>
        ) : (
          <div className="pic">{pic}</div>
        )}
        <figcaption>
          <div>
            <strong>{b.title}</strong>
            {b.text ? <span className="soft sm">{b.text}</span> : ''}
          </div>
          {ib('edit', 'Edit ' + b.title, 'editPin', b.id)}
        </figcaption>
      </figure>
    );
  });
  if (p.word)
    pins.splice(
      Math.min(1, pins.length),
      0,
      <div className="pin word">
        <p className="w">{p.word}</p>
        <p className="soft" style={{ marginTop: '8px' }}>
          {p.theme || ''}
        </p>
      </div>,
    );
  return (
    <>
      {headBar(
        pageName('vision'),
        'The life you are growing into. Tap a picture to see how close it is, or edit it to use your own photo.',
        <>
          {btn(
            <>
              {icon('plus')}
              {'Add picture'}
            </>,
            'newPin',
            '',
          )}
          {btn('Add quote', 'newPin', 'ghost', 'quote')}
        </>,
      )}
      {pins.length ? (
        <div className="collage">{items(pins)}</div>
      ) : (
        empty('Your board is empty.', btn('Add your first picture', 'newPin'))
      )}
      <div className="half mt">
        <section className="card">
          <div className="row between">
            <h2>Who I am becoming</h2>
            {ib('edit', 'Edit who I am becoming', 'editText', 'identity')}
          </div>
          {p.identity ? (
            <p className="quote pre">{p.identity}</p>
          ) : (
            <p className="soft">Describe your future self in a few sentences.</p>
          )}
        </section>
        <section className="card">
          <div className="row between">
            <h2>My dream life</h2>
            {ib('edit', 'Edit my dream life', 'editText', 'dream')}
          </div>
          {p.dream ? (
            <p className="pre">{p.dream}</p>
          ) : (
            <p className="soft">Describe the life you want by the end of the year.</p>
          )}
        </section>
        <section className="card">
          <div className="row between">
            <h2>A day in my dream life</h2>
            {ib('plus', 'Add a moment', 'editMoment')}
          </div>
          {S.dreamDay.length ? (
            <dl className="dream">
              {items(
                S.dreamDay.map((m) => (
                  <>
                    <dt>{m.time}</dt>
                    <dd className="row between">
                      <span>{m.text}</span>
                      {ib('edit', 'Edit ' + m.time, 'editMoment', m.id)}
                    </dd>
                  </>
                )),
              )}
            </dl>
          ) : (
            <p className="soft">Add the moments of an ordinary, lovely day.</p>
          )}
        </section>
        <section className="card">
          <div className="row between">
            <h2>Affirmations</h2>
            {ib('plus', 'Add an affirmation', 'editAff')}
          </div>
          <div className="list">
            {items(
              S.affirmations.map((a) => (
                <div className="item">
                  <p className="grow t">{a.text}</p>
                  {ib('edit', 'Edit affirmation', 'editAff', a.id)}
                </div>
              )),
            ) || <p className="soft">Add a line you want to believe.</p>}
          </div>
        </section>
      </div>
      <section className="mt">
        <div className="row between" style={{ marginBottom: '14px' }}>
          <h2>A letter from my future self</h2>
          {ib('edit', 'Edit the letter', 'editText', 'letter')}
        </div>
        {p.letter ? (
          <div className="letter pre">{p.letter}</div>
        ) : (
          empty('Write a letter from the last day of your year.', btn('Write it', 'editText', '', 'letter'))
        )}
      </section>
    </>
  );
}

export { VisionPage };
