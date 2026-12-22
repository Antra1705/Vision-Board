import { hosted } from '../site.js';
import React from 'react';
import { D, S, Calc, commit } from '../store.js';
import { headBar } from '../widgets.jsx';
import { Records, field as f, titleField as title, dateField } from './Records.jsx';
import { openForm } from '../ui.jsx';
function Profiles() {
  const [errors, set] = React.useState([]);
  const handles = S.settings.handles || {};
  React.useEffect(() => {
    let stopped = false;
    async function refresh() {
      for (const platform of ['github', 'leetcode']) {
        const handle = handles[platform];
        if (
          !handle ||
          stopped ||
          (S.profiles?.[platform]?.date === D.today() && S.profiles[platform].handle === handle)
        )
          continue;
        try {
          const r = await fetch(hosted ? '/api/progress' : '/.netlify/functions/progress', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ platform, handle }),
          });
          if (!r.ok) throw Error();
          const data = await r.json();
          if (!stopped && S.settings.handles?.[platform] === handle)
            commit(() => {
              (S.profiles ??= {})[platform] = { ...data, handle, date: D.today() };
            });
        } catch {
          if (!stopped) set((old) => [...new Set([...old, platform])]);
        }
      }
    }
    if (location.protocol !== 'file:') refresh();
    return () => {
      stopped = true;
    };
  }, [handles.github, handles.leetcode, handles.refresh]);
  return (
    <section className="card stack">
      <h2>Public profiles</h2>
      <p className="soft sm">
        Optional. On the hosted site, opening Career refreshes public counts daily. Only your handles go to
        GitHub and LeetCode via the site. Counts stay separate from personal goals to avoid double counting.
      </p>
      {['github', 'leetcode'].map((k) => {
        const x = S.profiles?.[k];
        return (
          handles[k] && (
            <div key={k}>
              <strong>
                {handles[k]} · {k === 'github' ? 'GitHub merged PRs' : 'LeetCode solved'} · {x?.total ?? '—'}
              </strong>
              {x && (
                <p>
                  {D.fmt(x.date)} · {x.details.join(' · ')}
                </p>
              )}
              {(location.protocol === 'file:' || errors.includes(k)) && (
                <p role="status">
                  Refresh unavailable. Check the handle and hosted connection. Manual tracking is available
                  below.
                </p>
              )}
            </div>
          )
        );
      })}
      <button
        className="btn ghost small"
        onClick={() =>
          openForm({
            title: 'Public usernames',
            intro: 'Clear a username to disconnect.',
            fields: [
              f('github', 'GitHub', 'text', handles.github),
              f('leetcode', 'LeetCode', 'text', handles.leetcode),
            ],
            save: (o) => {
              set([]);
              commit(() => {
                S.settings.handles = { ...o, refresh: Date.now() };
                for (const k of Object.keys(o)) if (S.profiles && handles[k] !== o[k]) delete S.profiles[k];
              });
            },
          })
        }
      >
        Connect or refresh
      </button>
    </section>
  );
}
const roles = ['SWE', 'Data science', 'Other'];
const pipeline = ['Applied', 'Shortlisted', 'OA', 'Interview', 'Rejected', 'Offered'];
const goal = (id, rx) =>
  S.goals.find((g) => g.id === id)?.actions.find((a) => a.type === 'count' && rx.test(a.title));
export function CareerPage() {
  const [filter, set] = React.useState(''),
    [topic, choose] = React.useState(''),
    t = D.today();
  const dsa = goal('dsa', /problem/i),
    pr = goal('gsoc', /pull request/i);
  const problems = S.problems || [],
    apps = S.applications || [];
  return (
    <>
      {headBar('Career', 'Practice, open source and placements.')}
      <div className="stack studio gap-l">
        <Profiles />
        <section className="card stack">
          <h2>DSA · {dsa ? Calc.value(dsa) + ' / ' + dsa.target : problems.length + ' problems'}</h2>
          <p>
            {problems.filter((x) => x.next && x.next <= t).length} due for revision.{' '}
            <a href="#goals" className="link">
              Update goal counters
            </a>
          </p>
          <select
            className="in"
            aria-label="Filter problems"
            value={topic}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">All topics</option>
            <option value="!">Revision due</option>
            {[...new Set(problems.map((x) => x.topic))].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <Records
            name="problem"
            store="problems"
            filter={(x) => !topic || (topic === '!' ? x.next && x.next <= t : x.topic === topic)}
            fields={[
              title('Problem'),
              f('topic', 'Topic', 'text', '', true),
              f('level', 'Difficulty', ['Easy', 'Medium', 'Hard']),
              dateField(),
              f('next', 'Revise on', 'date', D.add(t, 7)),
              f('notes', 'Approach', 'area'),
            ]}
            describe={(x) => (
              <>
                {x.title} · {x.topic} · {x.level}
                <p className="soft sm">
                  {x.next && 'Revise ' + D.fmt(x.next)} {x.notes}
                </p>
              </>
            )}
          />
        </section>
        <section className="card stack">
          <h2>GSoC</h2>
          {pr && (
            <p>
              {Calc.value(pr)} / {pr.target} merged PRs {pr.due && 'by ' + D.long(pr.due)}
            </p>
          )}
          <Records
            name="contribution"
            store="projects"
            fields={[
              title('Organisation'),
              f('type', 'Type', [
                'Shortlist',
                'Issue',
                'Pull request',
                'Mentor discussion',
                'Proposal draft',
              ]),
              f('status', 'Stage', ['Planned', 'In progress', 'In review', 'Merged', 'Submitted', 'Closed']),
              dateField(),
              f('url', 'Issue, PR or document URL', 'url'),
              f('notes', 'Mentor, feedback or draft', 'area'),
            ]}
            describe={(x) => (
              <>
                {x.title} · {x.type} · {x.status}
                <p className="soft sm">
                  {D.fmt(x.date)} · {x.notes}
                </p>
                {x.url?.startsWith('https://') && (
                  <a className="link" href={x.url} target="_blank" rel="noreferrer">
                    Open link
                  </a>
                )}
              </>
            )}
          />
        </section>
        <section className="card stack">
          <h2>Applications · {apps.length}</h2>
          <div className="acts">
            {['', ...pipeline].map((k) => (
              <button key={k} className={'btn small ' + (filter === k ? '' : 'ghost')} onClick={() => set(k)}>
                {k || 'All'} {apps.filter((x) => !k || x.stage === k).length}
              </button>
            ))}
          </div>
          <Records
            name="application"
            store="applications"
            filter={(x) => !filter || x.stage === filter}
            fields={[
              title('Company'),
              f('role', 'Role'),
              f('stage', 'Stage', pipeline, filter),
              dateField(),
              f('next', 'Next round', 'date'),
              f('resume', 'Resume version'),
              f('notes', 'Notes', 'area'),
            ]}
            describe={(x) =>
              [x.title, x.role, x.stage, x.next && D.fmt(x.next), x.resume].filter(Boolean).join(' · ')
            }
          />
        </section>
        <section className="card stack">
          <h2>Target companies</h2>
          <Records
            name="company"
            store="companies"
            fields={[
              title('Company'),
              f('lpa', 'Target ₹ LPA', 'number', 20),
              f('role', 'Track', roles),
              f('prep', 'Preparation and gaps', 'area'),
              f('ready', 'Ready to apply', 'check'),
            ]}
            describe={(x) =>
              x.title + ' · ₹' + x.lpa + ' LPA · ' + x.role + ' · ' + (x.ready ? 'Ready' : x.prep)
            }
          />
        </section>
        <section className="card stack">
          <h2>Resume versions</h2>
          <Records
            name="resume"
            store="resumes"
            fields={[
              title('Version'),
              f('role', 'Track', roles),
              dateField(),
              f('url', 'Private document URL', 'url'),
              f('notes', 'Changes', 'area'),
            ]}
            describe={(x) => (
              <>
                {x.role} · {x.title} · {D.fmt(x.date)}{' '}
                {x.url?.startsWith('https://') && (
                  <a className="link" href={x.url} target="_blank" rel="noreferrer">
                    Open resume
                  </a>
                )}
                <p className="soft sm">{x.notes}</p>
              </>
            )}
          />
        </section>
      </div>
    </>
  );
}
