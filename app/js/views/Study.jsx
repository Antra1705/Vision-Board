import React from 'react';
import { S, D, commit, Calc, uid } from '../store.js';
import { openForm, toast } from '../ui.jsx';
import { headBar } from '../widgets.jsx';
import { attendance, estimate, parts } from '../academics.js';
import { courses, record, forecast, gpa, slots, plan, savePlan, clashes } from '../planning.js';
import { Records, field, titleField } from './Records.jsx';
import { Semester } from './Semester.jsx';
export function scoreForm(c, patch = {}, warning = '') {
  const r = { ...record(c), ...patch };
  openForm({
    title: c.name,
    intro:
      warning +
      ' Illustrative weights and cutoffs only. Replace them with your course rules. Leave unknown scores blank. Use zero weight for unused assessments.',
    fields: [
      ...parts.flatMap((p, i) => [
        field('s' + i, p + ' score', 'number', r['s' + i]),
        [
          field('m' + i, 'Out of', 'number', r['m' + i], true),
          field('w' + i, 'Weight (%)', 'number', r['w' + i], true),
        ],
      ]),
      field('cuts', 'Estimated thresholds for S A B C D E', 'text', r.cuts, true),
    ],
    save: (o) => {
      const error = estimate({ ...r, ...o }, c.grade).error;
      if (error) {
        return scoreForm(c, { ...r, ...o }, error);
      }
      commit(
        () => {
          (S.marks ??= {})[c.id] = { ...record(c), ...o };
        },
        'Saved marks',
        true,
      );
    },
  });
}
function courseForm(c) {
  openForm({
    title: c ? 'Course settings' : 'Add course',
    fields: [
      ...(!c ? [field('code', 'Course code', 'text', '', true)] : []),
      field('name', 'Course name', 'text', c?.name, true),
      field('credits', 'Credits', 'number', c?.credits ?? 3, true),
      field('target', 'Semester target', 'number', S.settings.semester?.target ?? 9.5, true),
    ],
    save: ({ code, name, credits, target }) => {
      const id = c?.id || code.toUpperCase();
      if (
        !credits ||
        target <= 0 ||
        target > 10 ||
        (!c && (!/^[A-Z0-9_-]+$/.test(id) || courses().some((x) => x.id === id)))
      )
        return toast('Check credits, target and unique course code.');
      commit(
        () => {
          const p = (S.settings.semester ??= { courses: [] });
          p.target = target;
          if (c) Object.assign(c, { name, credits });
          else p.courses.push({ id, name, credits, grade: 'A', initial: 'A' });
        },
        'Saved course',
        true,
      );
    },
    del:
      c &&
      (() =>
        commit(
          () => {
            S.settings.semester.courses = courses().filter((x) => x !== c);
            if (S.marks) delete S.marks[c.id];
            S.modules = S.modules?.filter((m) => m.course !== c.id) || [];
          },
          'Course and modules removed',
          true,
        )),
  });
}
function Course({ c }) {
  const r = record(c),
    e = forecast(c);
  function log(present, total, minimum = r.minimum) {
    if (
      present > total ||
      !Number.isInteger(total) ||
      !Number.isInteger(present) ||
      minimum <= 0 ||
      minimum > 100
    )
      return toast('Check the class counts and minimum percentage.');
    commit(
      () => {
        (S.marks ??= {})[c.id] = { ...r, present, total, minimum };
      },
      'Updated attendance',
      true,
    );
  }
  return (
    <details className="card">
      <summary>
        <strong>
          {c.id} · {c.name}
        </strong>
        <p className="soft sm">
          {attendance(r)} · {e.grade ? 'Estimate ' + e.grade : 'Planned ' + c.grade}
        </p>
      </summary>
      <div className="stack">
        <p>
          {r.present} / {r.total} attended · {r.minimum}% minimum
        </p>
        <div className="acts">
          <button className="btn small" onClick={() => log(r.present + 1, r.total + 1)}>
            Attended
          </button>
          <button className="btn ghost small" onClick={() => log(r.present, r.total + 1)}>
            Missed
          </button>
          <button
            className="link"
            onClick={() =>
              openForm({
                title: 'Attendance',
                fields: ['present', 'total', 'minimum'].map((k, i) =>
                  field(k, ['Attended', 'Classes held', 'Minimum %'][i], 'number', r[k], true),
                ),
                save: (o) => log(o.present, o.total, o.minimum),
              })
            }
          >
            Set counts
          </button>
        </div>
        {e.auto && (
          <p className="soft sm">
            Includes scored assignments from College. A manually entered DA score overrides them.
          </p>
        )}
        <p>
          {e.earned.toFixed(2)} of {e.weight} weighted points recorded.{' '}
          {e.grade && 'At this pace, ' + e.pct.toFixed(1) + '%.'}{' '}
          {e.needed !== null
            ? e.needed > r.m4
              ? 'Target beyond remaining marks.'
              : 'Need ' + e.needed + '/' + r.m4 + ' in FAT for ' + c.grade + '.'
            : r.w4 && !e.weight
              ? 'Enter internal scores for a FAT target.'
              : ''}
        </p>
        <p className="sm soft">
          {parts
            .map((p, i) =>
              r['w' + i] ? p + ' ' + (r['s' + i] === '' ? '–' : (r['s' + i] ?? '–')) + '/' + r['m' + i] : '',
            )
            .filter(Boolean)
            .join(' · ')}
        </p>
        <div className="acts">
          <button className="btn small" onClick={() => scoreForm(c)}>
            Marks &amp; weights
          </button>
          <button className="link" onClick={() => courseForm(c)}>
            Course settings
          </button>
        </div>
        <h3>Syllabus</h3>
        <Records
          name="module"
          store="modules"
          initial={{ course: c.id }}
          filter={(x) => x.course === c.id}
          fields={[
            titleField('Module or topic'),
            field('stage', 'Preparation', ['To learn', 'Learning', 'Prepared', 'Revised']),
          ]}
          describe={(x) => x.title + ' · ' + x.stage}
        />
      </div>
    </details>
  );
}
export function Proposal({ proposal, close }) {
  return (
    <div className="stack">
      {proposal.rows.map((r) => (
        <p key={r.source}>
          {D.fmt(r.date)} · {r.time} · {r.title}
        </p>
      ))}
      {proposal.missed.length > 0 && (
        <p className="soft">No earlier slot for {proposal.missed.join(', ')}. Review these manually.</p>
      )}
      {proposal.rows.length ? (
        <button
          className="btn"
          onClick={() => {
            close?.();
            savePlan(proposal.rows);
          }}
        >
          Schedule {proposal.rows.length} blocks
        </button>
      ) : (
        <p>No new blocks to schedule.</p>
      )}
    </div>
  );
}
export function StudyPage() {
  const [date, set] = React.useState(D.today()),
    [mode, choose] = React.useState(null);
  const busy = clashes();
  return (
    <>
      {headBar(
        'Study',
        'Attendance, revision and semester estimates.',
        <button className="btn" onClick={() => courseForm()}>
          Add course
        </button>,
      )}
      <div className="stack gap-l studio">
        <section className="card stack">
          <h2>{gpa()}</h2>
          <p className="soft sm">
            Estimates use the average on graded work and your editable cutoffs. Check the weights for each
            course, especially labs.
          </p>
        </section>
        <Semester />
        <section className="card stack">
          <h2>Make time for study</h2>
          <p>
            45-minute slots between 8 am and 9 pm. Untimed tasks stay flexible. Check the plan before adding
            it to Today.
          </p>
          <div className="acts">
            <button className="btn small" onClick={() => choose(false)}>
              Plan my week
            </button>
            <button className="btn ghost small" onClick={() => choose(true)}>
              Exam mode · 21 days
            </button>
          </div>
          {typeof mode === 'boolean' && <Proposal proposal={plan(mode)} close={() => choose(null)} />}
          <label className="f">
            Free slots
            <input
              type="date"
              min={D.today()}
              value={date}
              onChange={(e) => {
                if (D.valid(e.target.value) && e.target.value >= D.today()) set(e.target.value);
              }}
            />
          </label>
          <div className="acts">
            {slots(date).map((time) => (
              <button
                className="btn ghost small"
                key={time}
                onClick={() =>
                  openForm({
                    title: D.fmt(date) + ' · ' + time,
                    fields: [titleField('Study task')],
                    save: (o) =>
                      commit(
                        () =>
                          S.tasks.push({ ...o, id: uid(), date, time, scope: 'day', mins: 45, done: null }),
                        'Added study block',
                        true,
                      ),
                  })
                }
              >
                {time}
              </button>
            ))}
            {!slots(date).length && 'No open blocks.'}
          </div>
          <details>
            <summary>Deadline clashes · {busy.length}</summary>
            {busy.map(({ date, items, close }) => (
              <div key={date} className="item">
                <div>
                  <strong>
                    {D.fmt(date)} · {items.length} deadlines
                  </strong>
                  <p>{items.map((x) => [x.course, x.title].filter(Boolean).join(' ')).join(', ')}</p>
                  {close.length > 0 && (
                    <p className="soft sm">
                      Nearby · {close.map((x) => D.fmt(x.date) + ' ' + x.title).join(', ')}
                    </p>
                  )}
                  <button className="link" onClick={() => choose(date)}>
                    Plan earlier study blocks
                  </button>
                  {mode === date && <Proposal proposal={plan(date)} close={() => choose(null)} />}
                </div>
              </div>
            ))}
          </details>
        </section>
        {courses().map((c) => (
          <Course key={c.id} c={c} />
        ))}
      </div>
    </>
  );
}
