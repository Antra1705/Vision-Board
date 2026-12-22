import React from 'react';
import { S, clamp, D, Calc } from '../store.js';
import { icon, heroArt } from '../illustrations.jsx';
import { items, btn, check } from '../widgets.jsx';
import { blossomSmall } from './rows.jsx';
function HardPage({ arg: n }) {
  const l = S.hard,
    i = clamp(parseInt(n, 10) || 0, 0, l.length),
    t = D.today(),
    x = l[i],
    close = (
      <a
        className="ib"
        href="#home"
        aria-label="Close"
        style={{ position: 'absolute', right: '14px', top: '14px' }}
      >
        {icon('x')}
      </a>
    );
  const dots = (
      <div className="steps" aria-hidden="true">
        {items(l.map((_, k) => <i className={k <= i ? 'on' : ''}></i>))}
      </div>
    ),
    tiny = Calc.dueOn(t).filter((h) => h.tiny && !Calc.got(h, t));
  let body;
  if (!l.length)
    body = (
      <>
        <h1 tabIndex="-1">Take it slowly</h1>
        <p className="soft" style={{ margin: '12px 0 18px' }}>
          Add the things that help you, in order.
        </p>
        {btn('Add a step', 'editHard')}
      </>
    );
  else if (i >= l.length)
    body = (
      <>
        <h1 tabIndex="-1">That's enough for today</h1>
        <p style={{ margin: '14px 0 20px' }}>
          You didn't quit. You looked after yourself, and that counts as coming back.
        </p>
        <div className="acts">
          <a className="btn" href="#home">
            Back home
          </a>
          {btn('Edit these steps', 'hardList', 'ghost')}
        </div>
      </>
    );
  else
    body = (
      <>
        {dots}
        <h1 tabIndex="-1">{x.title}</h1>
        <p className="pre" style={{ margin: '14px 0 20px', fontSize: '1.1em' }}>
          {x.text}
        </p>
        {x.url && /^(https?:|tel:)/i.test(x.url) ? (
          <p style={{ marginBottom: '18px' }}>
            <a className="btn ghost" href={x.url} target="_blank" rel="noopener">
              Open {x.title.toLowerCase()}
            </a>
          </p>
        ) : (
          ''
        )}
        {x.kind === 'proof' ? (
          <div className="list" style={{ marginBottom: '18px' }}>
            {items(
              S.proof.slice(0, 6).map((p) => (
                <div className="item">
                  {blossomSmall(true)}
                  <p className="grow t">{p.text}</p>
                </div>
              )),
            )}
          </div>
        ) : (
          ''
        )}
        {x.kind === 'tiny' ? (
          <>
            <div className="list" style={{ marginBottom: '18px' }}>
              {items(
                tiny.slice(0, 5).map((h) => (
                  <div className="item">
                    {check(0, h.tiny, 'tiny', h.id, t)}
                    <span className="grow t">{h.tiny}</span>
                  </div>
                )),
              )}
            </div>
            <p style={{ marginBottom: '18px' }}>
              {S.rest.includes(t) ? (
                <span className="tag">Today is a rest day</span>
              ) : (
                btn('Or make today a rest day', 'rest', 'ghost', t)
              )}
            </p>
          </>
        ) : (
          ''
        )}
        <div className="acts">
          <a className="btn" href={`#hard/${i + 1}`}>
            {i === l.length - 1 ? 'Finish' : 'Next'}
          </a>
          {i ? (
            <a className="btn ghost" href={`#hard/${i - 1}`}>
              Back
            </a>
          ) : (
            ''
          )}
        </div>
      </>
    );
  return (
    <div className="solo hardday">
      {heroArt()}
      <section className="card">
        {close}
        {body}
        <p className="soft sm" style={{ marginTop: '26px' }}>
          If this feels heavier than a hard day, please tell someone close to you, or call Tele-MANAS on{' '}
          <a href="tel:14416">14416</a>. It's free, any time, across India.
        </p>
      </section>
    </div>
  );
}

export { HardPage };
