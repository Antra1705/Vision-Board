import React from 'react';
import { fromHome, pageName } from './navigation.jsx';
import { Calc, D, S, num, clamp, find } from '../store.js';
import { headBar, btn, bar, link, plot, items, ib } from '../widgets.jsx';
import { icon } from '../illustrations.jsx';
import { rs } from '../ui.jsx';
const TX = {
  get home() {
    return fromHome();
  },
  earned: 'Earned',
  spent: 'Spent',
  saved: 'Moved to savings',
};
function MoneyPage() {
  const m = Calc.money(),
    mon = D.monday(D.today()),
    tx = [...S.money.tx].sort((a, b) => (a.date < b.date ? 1 : -1)),
    over = m.weekly !== null && m.week > m.weekly;
  const weeks = [...Array(8)].map((_, i) => {
    const s = D.add(mon, -7 * (7 - i)),
      e = D.add(s, 6);
    return {
      label: D.fmt(s),
      v: S.money.tx
        .filter((x) => x.type === 'spent' && x.date >= s && x.date <= e)
        .reduce((a, x) => a + num(x.amount), 0),
    };
  });
  return (
    <>
      {headBar(
        pageName('money'),
        '',
        <>
          {btn(
            <>
              {icon('plus')}
              {'Log spending'}
            </>,
            'newTx',
            '',
            'spent',
          )}
          {btn('Log earnings', 'newTx', 'ghost', 'earned')}
          {btn(TX.home, 'newTx', 'ghost', 'home')}
        </>,
      )}
      <div className="two">
        <div className="stack gap-l">
          <section className="card">
            <h2>Safe to spend this week</h2>
            {m.weekly === null ? (
              <>
                <p className="soft" style={{ marginBottom: '14px' }}>
                  {m.any
                    ? 'Tell me how long your money needs to last, and this becomes a weekly amount.'
                    : 'Log the money you have, then set the date it needs to last until.'}
                </p>
                {m.any
                  ? btn('Set the date', 'moneyUntil')
                  : btn(
                      <>
                        {icon('plus')}
                        {TX.home}
                      </>,
                      'newTx',
                      '',
                      'home',
                    )}
              </>
            ) : (
              <>
                <p className="big num">{rs(Math.max(0, m.weekly - m.week))}</p>
                <p className="soft" style={{ margin: '8px 0 14px' }}>
                  {over
                    ? `You have gone ${rs(m.week - m.weekly)} over this week. Next week's amount adjusts by itself.`
                    : `You have used ${rs(m.week)} of ${rs(m.weekly)}.`}
                </p>
                {bar(m.weekly ? clamp(m.week / m.weekly) : 0, 'wkspend', 'Spent this week')}
                <p className="soft sm" style={{ marginTop: '10px' }}>
                  {rs(m.left)} left, to last until {D.fmt(S.money.until, { day: 'numeric', month: 'long' })}.{' '}
                  {link('Change', 'moneyUntil')}
                </p>
              </>
            )}
          </section>
          <section className="card">
            <h2>Spending by week</h2>
            {weeks.some((w) => w.v) ? (
              plot('col', weeks, {
                fmt: rs,
                label: 'Spending in each of the last 8 weeks',
                head: ['Week of', 'Spent'],
              })
            ) : (
              <p className="soft">Your chart starts with the first spending you log.</p>
            )}
          </section>
          <section className="card">
            <h2>History</h2>
            {tx.length ? (
              <>
                <div className="list">
                  {items(
                    tx.slice(0, 40).map((x) => (
                      <div className="item">
                        <div className="grow t">
                          {x.note || TX[x.type]}
                          <span className="s">
                            {D.fmt(x.date)} · {TX[x.type]}
                            {x.potId && find(S.money.pots, x.potId)
                              ? ' for ' + find(S.money.pots, x.potId).name
                              : ''}
                          </span>
                        </div>
                        <span className="num">
                          {x.type === 'home' || x.type === 'earned' ? '+' : '−'}
                          {rs(num(x.amount))}
                        </span>
                        {ib('edit', 'Edit this entry', 'editTx', x.id)}
                      </div>
                    )),
                  )}
                </div>
                {tx.length > 40 ? <p className="soft sm">Showing the latest 40 entries.</p> : ''}
              </>
            ) : (
              <p className="soft">Nothing logged yet.</p>
            )}
          </section>
        </div>
        <div className="stack gap-l">
          <section className="card">
            <h3>Earned by you</h3>
            <p className="big num">{rs(m.earned)}</p>
            {items(
              S.goals
                .filter((g) => g.actions.some((a) => a.source === 'earned'))
                .map((g) => {
                  const a = g.actions.find((x) => x.source === 'earned');
                  return (
                    <>
                      <div style={{ margin: '12px 0 6px' }}>
                        {bar(Calc.action(a), 'earn', 'Earnings goal')}
                      </div>
                      <a className="sm" href={`#goal/${g.id}`}>
                        Goal: {rs(num(a.target))}
                      </a>
                    </>
                  );
                }),
            )}
          </section>
          <section className="card">
            <div className="row between">
              <h2>Savings goals</h2>
              {ib('plus', 'Add a savings goal', 'editPot')}
            </div>
            {items(
              S.money.pots.map((p) => {
                const v = Calc.pot(p),
                  T = num(p.target);
                return (
                  <div className="act">
                    <div className="row between">
                      <div className="grow t">
                        {p.name}
                        {p.note ? (
                          <span className="soft sm" style={{ display: 'block' }}>
                            {p.note}
                          </span>
                        ) : (
                          ''
                        )}
                      </div>
                      {ib('edit', 'Edit ' + p.name, 'editPot', p.id)}
                    </div>
                    {T ? bar(clamp(v / T), 'p' + p.id, p.name) : ''}
                    <div className="row between sm">
                      <span className="num">
                        {rs(v)}
                        {T ? ' of ' + rs(T) : ' saved'}
                      </span>
                      {T
                        ? btn('Add savings', 'newTx', 'ghost small', 'saved', p.id)
                        : link('Set a price', 'editPot', p.id)}
                    </div>
                  </div>
                );
              }),
            ) || <p className="soft">Add something you are saving for.</p>}
          </section>
          <section className="card">
            <div className="row between">
              <h2>Gifts and ideas</h2>
              {ib('plus', 'Add a person', 'editGift')}
            </div>
            {items(
              S.money.gifts.map((g) => (
                <div className="item">
                  <div className="grow t">
                    {g.person}
                    <span className="s">
                      {g.idea ? g.idea : 'Write down things they mention'}
                      {g.price ? ' · ' + rs(num(g.price)) : ''}
                      {g.given ? ' · given' : ''}
                    </span>
                  </div>
                  {ib('edit', 'Edit gift for ' + g.person, 'editGift', g.id)}
                </div>
              )),
            ) || <p className="soft">Add the people you want to spoil.</p>}
          </section>
        </div>
      </div>
    </>
  );
}

/* ---------- Health ---------- */

export { MoneyPage, TX };
