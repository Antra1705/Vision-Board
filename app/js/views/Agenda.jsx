import { answer, Scan } from './Coach.jsx';
import React from 'react';
import { S, D, Calc, uid, commit } from '../store.js';
import { btn } from '../widgets.jsx';

import { openSheet } from '../ui.jsx';
import { parseLine, signature } from '../dateAssistant.js';
import { dueRow, KINDS } from './rows.jsx';
import { ReminderSettings } from '../Reminders.jsx';

const answerIntent = (text) =>
  !/[;\n]/.test(text.trim()) &&
  /gpa|plan.*week|weekly plan|exam mode|clashes|conflicts|missed|prioriti[sz]|hours? today|scored|marks/i.test(
    text,
  );
function Assistant() {
  const [message, setMessage] = React.useState('');
  const [drafts, setDrafts] = React.useState([]);
  const [error, setError] = React.useState('');
  const [response, respond] = React.useState(null);
  function review() {
    const result = answer(message);
    respond(result);
    if (result) {
      setDrafts([]);
      return;
    }

    const lines = message
      .split(/[;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    setError('');
    setDrafts(lines.map((line) => ({ ...parseLine(line, D.today(), S.due), raw: line })));
  }
  function update(i, field, value) {
    setError('');
    setDrafts(drafts.map((x, j) => (j === i ? { ...x, [field]: value } : x)));
  }
  function apply() {
    const known = new Set(S.due.map(signature)),
      moved = new Set();
    for (const x of drafts) {
      if (x.error || !x.title.trim() || !D.valid(x.date))
        return setError('Check the highlighted entries before saving.');
      if (x.id) {
        const saved = S.due.find((d) => d.id === x.id);
        if (JSON.stringify(saved) !== x.original || moved.has(x.id))
          return setError('This item changed or appears twice. Review your message again.');
        known.delete(signature(saved));
        moved.add(x.id);
      }
      const key = signature(x);
      if (known.has(key))
        return setError(
          x.title + ' is already listed for that date. Remove the duplicate or edit the existing date.',
        );
      known.add(key);
    }
    document.querySelector('#dlg').close();
    commit(
      () => {
        for (const { raw, original, previous, ...x } of drafts) {
          const data = { ...x, title: x.title.trim(), course: (x.course || '').trim().toUpperCase() };
          if (x.id)
            Object.assign(
              S.due.find((d) => d.id === x.id),
              data,
            );
          else S.due.push({ ...data, id: uid() });
        }
      },
      drafts.length === 1 ? 'College date saved.' : drafts.length + ' college dates saved.',
      true,
    );
  }
  return (
    <div className="stack assistant">
      <h2>Bloom assistant</h2>
      <p className="soft">
        Add assignments, projects, quizzes or exams. Use one per line. I read dates as day/month and choose
        the next occurrence if you leave out the year.
      </p>
      <p className="sm">
        Try “Plan my week”, “GPA”, “I scored 42/50 in CAT 1”, “I missed my DSA session”, “Clashes” or “I have
        two hours today”.
      </p>
      <Scan
        onText={(text) => {
          setMessage((old) => [old, text].filter(Boolean).join('\n'));
          respond(null);
          setDrafts([]);
        }}
      />
      <label className="f">
        What should I change?
        <textarea
          autoFocus
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            respond(null);
            setDrafts([]);
            setError('');
          }}
          placeholder={
            'Maths quiz 12 March at 3 pm\nCS101 assignment due tomorrow\nMove Maths quiz to 15 March'
          }
        />
      </label>
      <div className="row between">
        <span className="soft sm">Parsed on this device</span>
        <button className="btn small" disabled={!message.trim()} onClick={review}>
          {answerIntent(message) ? 'Review request' : 'Review dates'}
        </button>
      </div>
      {response && <section className="draft stack">{response}</section>}
      {drafts.map((x, i) => (
        <section key={i} className="draft stack">
          <div className="row between">
            <strong>
              {x.error
                ? 'Check line ' + (i + 1)
                : x.id
                  ? 'Move from ' + D.fmt(x.previous)
                  : 'Add ' + KINDS[x.kind].toLowerCase()}
            </strong>
            <button
              className="link sm"
              onClick={() => {
                setDrafts(drafts.filter((_, j) => i !== j));
                setError('');
              }}
            >
              Remove
            </button>
          </div>
          {x.error ? (
            <p role="alert">
              {x.raw} — {x.error}
            </p>
          ) : (
            <>
              <div className="f2 f">
                <label>
                  Title
                  <input value={x.title} onChange={(e) => update(i, 'title', e.target.value)} />
                </label>
                <label>
                  Course code
                  <input value={x.course || ''} onChange={(e) => update(i, 'course', e.target.value)} />
                </label>
              </div>
              <div className="f2 f">
                <label>
                  Date
                  <input type="date" value={x.date} onChange={(e) => update(i, 'date', e.target.value)} />
                </label>
                <label>
                  Time
                  <input
                    type="time"
                    value={x.time || ''}
                    onChange={(e) => update(i, 'time', e.target.value)}
                  />
                </label>
              </div>
              {x.date < D.today() && <p className="tag">This date is in the past.</p>}
            </>
          )}
        </section>
      ))}
      {error && <p role="alert">{error}</p>}
      {drafts.length > 0 && (
        <button disabled={drafts.some((x) => x.error)} className="btn" onClick={apply}>
          Save {drafts.length} {drafts.length === 1 ? 'date' : 'dates'}
        </button>
      )}
    </div>
  );
}
export function DateActions() {
  return (
    <div className="acts date-actions">
      <button className="btn small" onClick={() => openSheet(<Assistant />)}>
        <svg aria-hidden="true" className="ic" viewBox="0 0 24 24">
          <path d="M10 3Q11 11 19 12Q11 13 10 21Q9 13 1 12Q9 11 10 3ZM19 2v6m-3-3h6M19 16v4m-2-2h4" />
        </svg>
        Bloom assistant
      </button>
      {['assignment', 'quiz', 'exam'].map((kind) => (
        <React.Fragment key={kind}>{btn('Add ' + kind, 'editDue', 'ghost small', '', kind)}</React.Fragment>
      ))}
      <button className="link reminder-link" onClick={() => openSheet(<ReminderSettings />)}>
        <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 10a7 7 0 0 1 14 0v4l2 4H3l2-4zM10 21q2 2 4 0" />
        </svg>
        Reminders
      </button>
    </div>
  );
}
export function Agenda() {
  const [filter, setFilter] = React.useState('next');
  const today = D.today();
  const all = S.due
    .filter((x) => !Calc.passed(x) && (Calc.submits(x) || ['quiz', 'exam'].includes(x.kind)))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time || '23:59').localeCompare(b.time || '23:59'));
  const late = all.filter((x) => Calc.last(x) < today);
  const up = all.filter((x) => Calc.last(x) >= today);
  const groups = {
    assignment: up.filter(Calc.submits),
    quiz: up.filter((x) => x.kind === 'quiz'),
    exam: up.filter((x) => x.kind === 'exam'),
    late,
  };
  const list = filter === 'next' ? up : groups[filter];
  return (
    <section className="card agenda">
      <div className="row between">
        <h2>Coming up</h2>
        <a className="link sm" href="#college">
          All dates ↗
        </a>
      </div>
      <div className="acts date-filters">
        {[
          ['next', 'Next'],
          ['assignment', 'Work'],
          ['quiz', 'Quizzes'],
          ['exam', 'Exams'],
          ...(late.length ? [['late', 'Overdue']] : []),
        ].map(([k, label]) => (
          <button key={k} className={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>
            {label}
            {groups[k] ? ' ' + groups[k].length : ''}
          </button>
        ))}
      </div>
      {list.length ? (
        <div className="list" key={filter} tabIndex={0} role="region" aria-label="College dates">
          {list.map((x) => (
            <div className={'agenda-entry ' + x.kind} key={x.id}>
              <span className="type-label">{KINDS[x.kind]}</span>
              {dueRow(x)}
            </div>
          ))}
        </div>
      ) : (
        <p className="soft">
          No{' '}
          {filter === 'next'
            ? 'upcoming dates'
            : filter === 'assignment'
              ? 'submissions'
              : filter === 'late'
                ? 'overdue items'
                : filter === 'quiz'
                  ? 'quizzes'
                  : 'exams'}{' '}
          yet.
        </p>
      )}
    </section>
  );
}
