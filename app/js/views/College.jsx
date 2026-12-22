import { Semester } from './Semester.jsx';
import React from 'react';
import { D, Calc, S } from '../store.js';
import { headBar, btn, items, empty } from '../widgets.jsx';
import { pageName } from './navigation.jsx';
import { icon } from '../illustrations.jsx';
import { dueRow } from './rows.jsx';
import { DateActions } from './Agenda.jsx';
function CollegePage() {
  const [cKind, setKind] = React.useState('all');
  const t = D.today(),
    hit = (x) =>
      cKind === 'all' ||
      (['exam', 'quiz'].includes(cKind)
        ? x.kind === cKind
        : cKind === 'info'
          ? Calc.info(x) || x.kind === 'other'
          : Calc.submits(x)),
    all = S.due.filter(hit).sort(Calc.byDate),
    late = all.filter((x) => !Calc.passed(x) && Calc.last(x) < t),
    up = all.filter((x) => !Calc.passed(x) && Calc.last(x) >= t),
    done = all.filter(Calc.passed);
  const months = [...new Set(up.map((x) => D.month(x.date)))],
    sub = S.due.filter(Calc.submits),
    per = {};
  S.due
    .filter((x) => !x.done && Calc.submits(x) && x.date >= t)
    .forEach((x) => (per[x.date] = per[x.date] || []).push(x));
  const busy = Object.entries(per)
      .filter(([, l]) => l.length > 2)
      .sort(),
    codes = [...new Set(S.classes.map((c) => (c.title.match(/[A-Z]{4}\d{3}[A-Z]/) || [])[0]).filter(Boolean))]
      .filter((c) => !S.due.some((x) => x.course === c))
      .sort();
  const label = (c) => {
    const k = S.classes.find((x) => x.title.includes(c));
    return k ? k.title : c;
  };
  return (
    <>
      {headBar(
        pageName('college'),
        'Every submission, quiz and exam in one place.',
        <>
          {btn(
            <>
              {icon('plus')}
              {'Add date'}
            </>,
            'editDue',
          )}
          {btn('Paste from VTOP', 'vtop', 'ghost')}
        </>,
      )}
      <DateActions />
      <a className="link" href="#study">
        Study · Marks, attendance and revision ↗
      </a>
      <Semester />
      {S.due.length ? (
        <>
          <div className="row wrap between" style={{ marginBottom: '20px' }}>
            <div className="seg">
              {items(
                [
                  ['all', 'All'],
                  ['work', 'Submissions'],
                  ['exam', 'Exams'],
                  ['quiz', 'Quizzes'],
                  ['info', 'Holidays and events'],
                ].map(([k, n]) => (
                  <button
                    type="button"
                    aria-pressed={cKind === k}
                    data-act="cKind"
                    onClick={() => setKind(k)}
                  >
                    {n}
                  </button>
                )),
              )}
            </div>
            <p className="soft num">
              {sub.filter((x) => x.done).length} of {sub.length} submitted
            </p>
          </div>
          <div className="two">
            <div className="stack gap-l">
              {late.length ? (
                <section className="card back">
                  <h2>Past due</h2>
                  <p className="soft">Submit what you can, or tick it off if it's already in.</p>
                  <div className="list">{items(late.map(dueRow))}</div>
                </section>
              ) : (
                ''
              )}
              {items(
                months.map((m) => (
                  <section className="card">
                    <h2>{D.monthName(m)}</h2>
                    <div className="list">{items(up.filter((x) => D.month(x.date) === m).map(dueRow))}</div>
                  </section>
                )),
              ) || <p className="soft">Nothing coming up here.</p>}
              {done.length ? (
                <section className="card">
                  <h2>Finished</h2>
                  <div className="list">{items(done.reverse().map(dueRow))}</div>
                </section>
              ) : (
                ''
              )}
            </div>
            <div className="stack gap-l">
              {busy.length ? (
                <section className="card back">
                  <h3>Heavy days ahead</h3>
                  <p className="soft" style={{ marginBottom: '6px' }}>
                    Three or more are due on the same day, so start these early.
                  </p>
                  <div className="list">
                    {items(
                      busy.map(([d, l]) => (
                        <div className="item">
                          <div className="grow t">
                            <a href={`#day/${d}`}>
                              {D.fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}
                            </a>
                            <span className="s">
                              {l.length} due: {l.map((x) => `${x.title} (${x.course})`).join(', ')}
                            </span>
                          </div>
                        </div>
                      )),
                    )}
                  </div>
                </section>
              ) : (
                ''
              )}
              {codes.length ? (
                <section className="card">
                  <h3>No dates yet</h3>
                  <p className="soft" style={{ marginBottom: '6px' }}>
                    These classes have nothing added. Paste them from VTOP when the dates are up.
                  </p>
                  <div className="list">
                    {items(
                      codes.map((c) => (
                        <div className="item">
                          <span className="grow t">{label(c)}</span>
                        </div>
                      )),
                    )}
                  </div>
                </section>
              ) : (
                ''
              )}
            </div>
          </div>
        </>
      ) : (
        empty(
          'Copy an assignment table from VTOP and paste it here, or add dates one by one.',
          btn('Paste from VTOP', 'vtop'),
        )
      )}
    </>
  );
}

export { CollegePage };
