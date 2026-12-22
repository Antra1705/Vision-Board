import React from 'react';
import { S, Calc, D, commit, uid } from '../store.js';
import { courses, plan, gpa, slots, pending, clashes } from '../planning.js';
import { parts } from '../academics.js';
import { Proposal, scoreForm } from './Study.jsx';
const close = () => document.querySelector('#dlg').close();
export function answer(text) {
  if (/[;\n]/.test(text.trim())) return null;
  if (/\bgpa\b/i.test(text)) return <p>{gpa()}</p>;
  const score = text.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/),
    part = text.match(/\b(cat\s*[12]|fat|quiz|da)\b/i);
  if (score && part && /scored|marks?|score|got/i.test(text)) {
    const i = parts.findIndex(
      (p) => p.replace(' ', '').toLowerCase() === part[0].replace(/\s/g, '').toLowerCase(),
    );
    const match = courses().filter(
      (c) =>
        text.toLowerCase().includes(c.id.toLowerCase()) || text.toLowerCase().includes(c.name.toLowerCase()),
    );
    return (
      <>
        <p>
          Review {score[0]} for {parts[i]}. Choose a course and check the weights before saving.
        </p>
        {!courses().length && 'Add a course in Study first.'}
        {(match.length ? match : courses()).map((c) => (
          <button
            key={c.id}
            className="link"
            onClick={() => scoreForm(c, { ['s' + i]: +score[1], ['m' + i]: +score[2] })}
          >
            {c.id} · {c.name}
          </button>
        ))}
      </>
    );
  }
  if (/plan.*week|weekly plan|exam mode/i.test(text))
    return <Proposal proposal={plan(/exam mode/i.test(text))} close={close} />;
  if (/clashes|conflicts/i.test(text))
    return (
      <>
        {clashes().map((x) => (
          <p key={x.date}>
            {D.fmt(x.date)} · {x.items.map((i) => i.title).join(', ')}
          </p>
        ))}
        {!clashes().length && 'No overlapping deadlines.'}
      </>
    );
  const t = D.today();
  if (/missed|reschedule/i.test(text) && /session|task|missed/i.test(text)) {
    const topic =
      text.match(/(?:missed|reschedule)\s+(?:my\s+)?(.+?)\s+(?:session|task|today|yesterday|\.)/i)?.[1] ||
      (/dsa/i.test(text) ? 'DSA' : '');
    const options = S.tasks.filter(
      (k) =>
        k.scope === 'day' && !k.done && k.date <= t && k.title.toLowerCase().includes(topic.toLowerCase()),
    );
    const habit =
      topic && S.habits.find((h) => !h.paused && h.name.toLowerCase().includes(topic.toLowerCase()));
    if (!options.length && habit) {
      const date = Array.from({ length: 7 }, (_, i) => D.add(t, i)).find((d) => slots(d, 45).length);
      if (date) {
        const time = slots(date, 45)[0];
        return (
          <button
            className="btn"
            onClick={() => {
              close();
              commit(
                () =>
                  S.tasks.push({
                    date,
                    time,
                    id: uid(),
                    title: habit.name + ' · catch up',
                    mins: 45,
                    scope: 'day',
                    done: null,
                  }),
                'Catch-up session added',
                true,
              );
            }}
          >
            Schedule {habit.name} · {D.fmt(date)} {time}
          </button>
        );
      }
    }
    return (
      <>
        <p>Choose the unfinished task to move.{!options.length && ' No matching daily tasks.'}</p>
        {options.map((k) => {
          const date = Array.from({ length: 7 }, (_, i) => D.add(t, i)).find(
            (d) => slots(d, k.mins || 60).length,
          );
          const time = date && slots(date, k.mins || 60)[0];
          return (
            <button
              className="link"
              key={k.id}
              disabled={!date}
              onClick={() => {
                close();
                commit(() => Object.assign(k, { date, time }), 'Task moved', true);
              }}
            >
              {k.title} · {date ? D.fmt(date) + ' ' + time : 'No free slot this week'}
            </button>
          );
        })}
      </>
    );
  }
  if (/prioriti[sz]|hours? today/i.test(text)) {
    const hours = text.match(/(\d+(?:\.\d+)?|one|two|three|four)\s*hours?/i)?.[1]?.toLowerCase() || '2';
    let left = Math.min(1440, 60 * ({ one: 1, two: 2, three: 3, four: 4 }[hours] || Number(hours)));
    const work = [
      ...pending().filter((x) => x.date <= D.add(t, 1)),
      ...Calc.tasks('day', t).filter((x) => !x.done),
      ...pending().filter((x) => x.date > D.add(t, 1)),
    ];
    return (
      <>
        <p>Start with urgent deadlines, then today’s priorities.</p>
        {work.slice(0, 24).map((x) => {
          if (left <= 0) return null;
          const n = Math.min(left, x.mins || 45);
          left -= n;
          return (
            <p key={x.id}>
              {n} min · {x.course} {x.title} · {D.fmt(x.date)}
            </p>
          );
        })}
        {left > 0 && <p>{left} min free for revision or a break.</p>}
      </>
    );
  }
  return null;
}
export function Scan({ onText }) {
  const [status, set] = React.useState('');
  async function scan(file) {
    if (!file) return;
    if (file.size > 15000000) return set('Choose an image under 15 MB.');
    if (location.protocol === 'file:')
      return set('Open the hosted app to scan, or copy text from Photos and paste it here.');
    let worker;
    try {
      set('Reading…');
      const { createWorker } = await import('tesseract.js');
      const root = new URL('./ocr/', location.href).href;
      worker = await createWorker('eng', 1, {
        workerPath: root + 'worker.min.js',
        workerBlobURL: false,
        langPath: root,
        corePath: root + 'tesseract-core-lstm.wasm.js',
        errorHandler: () => set('Scan failed. Paste the text instead.'),
      });
      await worker.setParameters({ tessedit_pageseg_mode: '6' });
      const { data } = await worker.recognize(file);
      onText(data.text.trim());
      set('Check names, dates and times. Keep one event per line and include exam or quiz.');
    } catch {
      set('Scan failed. Paste the text instead.');
    } finally {
      await worker?.terminate();
    }
  }
  return (
    <details>
      <summary>Read an exam screenshot</summary>
      <label className="f">
        English text · processed on device
        <input
          type="file"
          accept="image/*"
          disabled={status === 'Reading…'}
          onChange={(e) => scan(e.target.files[0])}
        />
      </label>
      <p role="status">{status}</p>
    </details>
  );
}
