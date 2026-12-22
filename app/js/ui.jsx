import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { S, DAYS, Photos, num } from './store.js';
import { icon } from './illustrations.jsx';
const $ = (q, el = document) => el.querySelector(q);
const pct = (p) => Math.round(p * 100);
// A single task can move the average by only a few hundredths of a point.
export function bloomPercent(progress) {
  const value = Math.round(progress * 10000) / 100;
  if (value === 0 && progress > 0) return '<0.01%';
  if (value === 100 && progress < 1) return '>99.99%';
  return value + '%';
}
const nf = (n) => (Math.round(n * 100) / 100).toLocaleString('en-IN');
const cur = () => S.settings.cur || '₹';
const rs = (n) => (n < 0 ? '−' : '') + cur() + Math.abs(Math.round(n)).toLocaleString('en-IN');
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const lastV = {};
function animateValues() {
  const l = [...document.querySelectorAll('[data-vk]')];
  l.forEach((e) => e.style.setProperty('--v', lastV[e.dataset.vk] ?? 0));
  void document.body.offsetWidth;
  l.forEach((e) => {
    e.style.setProperty('--v', e.dataset.v);
    lastV[e.dataset.vk] = e.dataset.v;
  });
}

/* ---------- Toast ---------- */
let toastT;
const notices = createRoot($('#toast'));
function toast(msg, undo) {
  const t = $('#toast');
  notices.render(
    <>
      <span>{msg}</span>
      {undo && (
        <button
          type="button"
          onClick={() => {
            t.classList.remove('on');
            undo();
          }}
        >
          Undo
        </button>
      )}
    </>,
  );
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), undo ? 8000 : 4000);
}
function petals(x, y, n = 9, shower = false, drop = false) {
  if (calm()) return;
  const css = getComputedStyle(document.documentElement),
    cols = ['--p1', '--p2', '--gold'].map((c) => css.getPropertyValue(c));
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i');
    e.className = 'fx';
    const s = 7 + Math.random() * 8;
    e.style.cssText = `width:${s}px;height:${s * 0.62}px;border-radius:60% 40% 60% 40%;background:${cols[i % 3]}`;
    document.body.append(e);
    const x0 = shower ? Math.random() * innerWidth : x,
      y0 = shower ? -20 - Math.random() * 160 : y,
      a = Math.random() * 6.28,
      r = 26 + Math.random() * 38;
    const x1 = shower ? x0 + (Math.random() - 0.5) * 240 : x + Math.cos(a) * r,
      y1 = shower ? innerHeight + 40 : drop ? y + 110 + Math.random() * 110 : y + Math.sin(a) * r + 22,
      sp = (Math.random() - 0.5) * 700;
    e.animate(
      [
        { transform: `translate(${x0}px,${y0}px) rotate(0)`, opacity: 1 },
        { opacity: 1, offset: 0.6 },
        { transform: `translate(${x1}px,${y1}px) rotate(${sp}deg)`, opacity: 0 },
      ],
      {
        duration: shower
          ? 2600 + Math.random() * 2200
          : drop
            ? 1500 + Math.random() * 900
            : 750 + Math.random() * 350,
        easing: shower ? 'linear' : 'cubic-bezier(.16,1,.3,1)',
      },
    ).onfinish = () => e.remove();
  }
}

const dialogRoot = createRoot($('#dlg'));
let dialogId = 0;
export function showDialog(children, cancel = null) {
  const dlg = $('#dlg');
  dlg.oncancel = cancel;
  // A new key resets uncontrolled fields when editing another item.
  flushSync(() => dialogRoot.render(<React.Fragment key={++dialogId}>{children}</React.Fragment>));
}
function Close({ onClick }) {
  return (
    <button type="button" className="ib dlg-x" aria-label="Close" onClick={onClick}>
      {icon('x')}
    </button>
  );
}
function openSheet(children) {
  const d = $('#dlg');
  showDialog(
    <div style={{ padding: 26 }}>
      <Close onClick={() => d.close()} />
      {children}
    </div>,
  );
  d.showModal();
}
function Field({ field: f, error }) {
  const id = 'f-' + f.k,
    v = f.v ?? '',
    help = f.help ? <small id={id + '-h'}>{f.help}</small> : null;
  const base = { id, name: f.k, required: !!f.req, 'aria-describedby': f.help ? id + '-h' : undefined };
  let control;
  switch (f.t) {
    case 'days':
    case 'many': {
      const days = f.t === 'days';
      const options = days ? DAYS.map((d, i) => [i, d]) : f.o;
      const boxes = options.map(([k, label]) => (
        <label key={k} className={days ? undefined : 'chk'}>
          <input type="checkbox" name={f.k} value={k} defaultChecked={v.includes(k)} />
          {label}
        </label>
      ));
      return (
        <div className="f" role="group" aria-label={f.l}>
          <span className="lb">{f.l}</span>
          {days ? <div className="days">{boxes}</div> : boxes}
          {help}
        </div>
      );
    }
    case 'check':
      return (
        <div className="f">
          <label className="chk">
            <input type="checkbox" {...base} defaultChecked={!!v} />
            {f.l}
          </label>
          {help}
        </div>
      );
    case 'area':
      control = <textarea {...base} rows={f.rows || 4} placeholder={f.ph} defaultValue={v} />;
      break;
    case 'select':
      control = (
        <select {...base} defaultValue={v}>
          {f.o.map(([k, l], i) => (
            <option key={i} value={k}>
              {l}
            </option>
          ))}
        </select>
      );
      break;
    case 'photo':
      control = (
        <>
          <input type="file" accept="image/*" {...base} />
          {v && Photos.url[v] ? (
            <label className="chk">
              <input type="checkbox" name={f.k + '-rm'} />
              Remove the current photo
            </label>
          ) : null}
        </>
      );
      break;
    default:
      control = (
        <input
          type={f.t || 'text'}
          {...base}
          defaultValue={v}
          placeholder={f.ph}
          {...(f.t === 'number' ? { step: 'any', min: f.min, inputMode: 'decimal' } : {})}
          autoComplete="off"
        />
      );
  }
  return (
    <div className="f">
      <label htmlFor={id}>{f.l}</label>
      {control}
      {error && (
        <small className="err" role="alert">
          {error}
        </small>
      )}
      {help}
    </div>
  );
}
function PlannerForm({ title, fields, save, del, cancel, saveLabel = 'Save', intro }) {
  const dlg = $('#dlg');
  const [errors, setErrors] = React.useState({});
  const close = () => {
    dlg.close();
    cancel?.();
  };
  const show = (f) => <Field key={f.k} field={f} error={errors[f.k]} />;
  async function submit(ev) {
    ev.preventDefault();
    const form = ev.currentTarget,
      all = fields.flat();
    const bad = all.filter((f) => form.elements.namedItem('f-' + f.k)?.checkValidity() === false);
    if (bad.length) {
      setErrors(
        Object.fromEntries(
          bad.map((f) => [
            f.k,
            f.t === 'number'
              ? 'Enter a number' + (f.min !== undefined ? ' of ' + f.min + ' or more' : '') + '.'
              : 'Please fill this in.',
          ]),
        ),
      );
      form.elements.namedItem('f-' + bad[0].k).focus();
      return;
    }
    const o = {},
      fd = new FormData(form);
    for (const f of all) {
      if (f.t === 'check') o[f.k] = fd.has(f.k);
      else if (f.t === 'days') o[f.k] = fd.getAll(f.k).map(Number);
      else if (f.t === 'many') o[f.k] = fd.getAll(f.k);
      else if (f.t === 'photo') {
        const file = fd.get(f.k);
        try {
          o[f.k] = file && file.size ? await Photos.add(file) : fd.has(f.k + '-rm') ? '' : f.v || '';
        } catch {
          setErrors({ [f.k]: 'That photo could not be opened. Try a JPG or PNG.' });
          return;
        }
      } else if (f.t === 'number') {
        const s = String(fd.get(f.k)).trim();
        o[f.k] = s === '' ? '' : num(s);
      } else o[f.k] = String(fd.get(f.k) ?? '').trim();
    }
    dlg.close();
    save(o);
  }
  return (
    <form noValidate onSubmit={submit}>
      <h2>{title}</h2>
      <Close onClick={close} />
      {intro && <p className="soft">{intro}</p>}
      {fields.map((f, i) =>
        Array.isArray(f) ? (
          <div className="f2" key={i}>
            {f.map(show)}
          </div>
        ) : (
          show(f)
        ),
      )}
      <div className="foot">
        {del && (
          <button
            type="button"
            className="btn danger"
            onClick={() => {
              dlg.close();
              del();
            }}
          >
            Delete
          </button>
        )}
        <button type="button" className="btn ghost cancel" onClick={close}>
          Cancel
        </button>
        <button className="btn">{saveLabel}</button>
      </div>
    </form>
  );
}
function openForm(props) {
  const dlg = $('#dlg');
  showDialog(<PlannerForm {...props} />, props.cancel);
  dlg.showModal();
  if (matchMedia('(pointer:fine)').matches) $('input,textarea,select', dlg)?.focus();
}
export { openForm, toast, calm, petals, $, cur, openSheet, animateValues, nf, pct, rs };
