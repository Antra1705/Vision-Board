import React from 'react';
import { S, commit } from '../store.js';

import { points } from '../academics.js';
export function Semester() {
  const plan = S.settings.semester;
  if (!plan?.courses?.length) return null;
  const { courses, target } = plan;
  const total = courses.reduce((sum, c) => sum + c.credits, 0);
  const projected = courses.reduce((sum, c) => sum + c.credits * points[c.grade], 0) / total;
  const sCredits = courses.reduce((sum, c) => sum + (c.grade === 'S' ? c.credits : 0), 0);
  return (
    <details className="card semester">
      <summary>
        <span>
          Semester GPA goal <strong>{target.toFixed(2)}</strong>
        </span>
        <span className="soft sm">
          {courses.length} courses · {total} credits
        </span>
      </summary>
      <div className="stack">
        <p>
          <strong className="num">Projected GPA {projected.toFixed(2)}</strong> ·{' '}
          {projected >= target ? 'On target' : 'Below target'} with {sCredits} credits at S.
        </p>
        <p className="soft sm">
          Try different grade combinations. These are planned grades only. Changes save automatically and
          won’t count as completed work.
        </p>
        <div>
          {courses.map((c) => (
            <label className="semester-course" key={c.id}>
              <span>
                {c.name}
                <small>
                  {c.id} · {c.credits} {c.credits === 1 ? 'credit' : 'credits'}
                </small>
              </span>
              <select
                className="in"
                aria-label={'Planned grade for ' + c.id}
                value={c.grade}
                onChange={(e) => {
                  const grade = e.target.value;
                  commit(() => {
                    c.grade = grade;
                  });
                }}
              >
                {Object.entries(points).map(([letter, p]) => (
                  <option key={letter} value={letter}>
                    {letter} · {p}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <button
          className="link"
          type="button"
          onClick={() =>
            commit(
              () =>
                courses.forEach((c) => {
                  c.grade = c.initial;
                }),
              'Grade plan reset',
              true,
            )
          }
        >
          Restore example grades
        </button>
      </div>
    </details>
  );
}
