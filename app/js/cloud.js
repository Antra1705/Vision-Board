'use strict';
/* Accounts, and keeping one planner the same on every device.
   The planner always lives on the device first, so everything works offline. When there is a connection,
   changes from both sides are merged item by item, so two devices never overwrite each other. */

const Cloud = {
  on: () => !!(CLOUD.url && CLOUD.key),
  state: 'saved', dirty: true, going: null, again: false, timer: 0, seen: '',
  SAY: { saved: 'Saved to your account', saving: 'Saving…', offline: 'Offline. Saved on this device', expired: 'Log in again to keep syncing', error: "Couldn't sync. Trying again soon" },

  /* ---------- What this device remembers ---------- */
  read: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  session: () => Cloud.on() ? Cloud.read('bloom.session') : null,
  meta: () => Cloud.read('bloom.sync') || { owner: '', rev: 0 },
  setSession(r) { const was = Cloud.session(); localStorage.setItem('bloom.session', JSON.stringify({ access_token: r.access_token, refresh_token: r.refresh_token, until: Date.now() + (r.expires_in || 3600) * 1000, user: r.user ? { id: r.user.id, email: r.user.email } : was.user })); },
  /* The planner as it was when both sides last agreed. Merging compares against it. */
  keep(text, rev) { localStorage.setItem('bloom.sync', JSON.stringify({ owner: Cloud.session().user.id, rev })); try { localStorage.setItem('bloom.base', text); } catch { localStorage.removeItem('bloom.base'); } },
  show(s) { if (s) Cloud.state = s; document.querySelectorAll('[data-cloud]').forEach(e => { e.textContent = Cloud.SAY[Cloud.state]; e.dataset.cloud = Cloud.state; }); },

  /* ---------- Talking to the server ---------- */
  async call(path, { method = 'GET', body, token, prefer } = {}) {
    const r = await fetch(CLOUD.url.replace(/\/+$/, '') + path, { method, signal: AbortSignal.timeout(25000), cache: 'no-store', headers: { apikey: CLOUD.key, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...(prefer ? { Prefer: prefer } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch { /* not JSON */ }
    if (!r.ok) throw Object.assign(new Error((j && (j.msg || j.message || j.error_description)) || 'HTTP ' + r.status), { status: r.status, code: (j && (j.error_code || j.code || j.error)) || '' });
    return j;
  },
  async refresh() {
    const s = Cloud.session(); if (!s) throw Object.assign(new Error('Logged out'), { status: 401 });
    try { Cloud.setSession(await Cloud.call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: s.refresh_token } })); }
    catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 429) e.expired = true; throw e; }
  },
  async api(path, o = {}) {
    if (Cloud.session() && Cloud.session().until < Date.now() + 60000) await Cloud.refresh();
    const s = Cloud.session(); if (!s) throw Object.assign(new Error('Logged out'), { status: 401 });
    try { return await Cloud.call(path, { ...o, token: s.access_token }); }
    catch (e) { if (e.status !== 401 || o.again) throw e; await Cloud.refresh(); return Cloud.api(path, { ...o, again: true }); }
  },

  /* ---------- Syncing ---------- */
  /* Never swap the planner while someone is typing or has a form open. */
  busy: () => $('#dlg').open || !!(document.activeElement && document.activeElement.matches('#app input,#app textarea')),
  touch() { if (!Cloud.session()) return; Cloud.dirty = true; if (Cloud.state !== 'expired') Cloud.show('saving'); clearTimeout(Cloud.timer); Cloud.timer = setTimeout(() => Cloud.sync(), 1200); },
  sync() {
    if (!Cloud.session() || Cloud.meta().owner !== Cloud.session().user.id) return Promise.resolve();      // Also waits while someone is still choosing between two planners.
    if (Cloud.going) { Cloud.again = true; return Cloud.going; }
    const lock = f => navigator.locks ? navigator.locks.request('bloom-sync', f) : f();
    return Cloud.going = (async () => {
      try { do { Cloud.again = false; await lock(Cloud.once); } while (Cloud.again); if (Cloud.session()) Cloud.show(Cloud.dirty ? 'saving' : 'saved'); }
      catch (e) { if (!Cloud.session()) return; console.warn('Sync', e.message); Cloud.show(e.expired ? 'expired' : e instanceof TypeError || /abort|timeout/i.test(e.name) ? 'offline' : 'error'); }
      finally { Cloud.going = null; }
    })();
  },
  async once() {
    const me = Cloud.session().user.id, mine = '/rest/v1/plans?user_id=eq.' + me;
    for (let i = 0; i < 6; i++) {
      const row = (await Cloud.api(mine + '&select=rev'))[0], had = Cloud.meta().rev;
      if (!row) {
        if (!S) return; const sent = JSON.stringify(S);
        try { await Cloud.api('/rest/v1/plans', { method: 'POST', body: { data: S, rev: 1 }, prefer: 'return=minimal' }); } catch (e) { if (e.code === '23505') continue; throw e; }
        Cloud.keep(sent, 1); continue;
      }
      if (row.rev !== had) {
        const full = (await Cloud.api(mine + '&select=rev,data'))[0]; if (!full) continue;
        if (Cloud.busy()) { clearTimeout(Cloud.timer); Cloud.timer = setTimeout(() => Cloud.sync(), 2500); return; }
        const theirs = normalise(full.data), first = !S; S = first ? theirs : normalise(merge3(Cloud.read('bloom.base') || undefined, S, JSON.parse(JSON.stringify(theirs))));
        localStorage.setItem(KEY, JSON.stringify(S)); Cloud.keep(JSON.stringify(theirs), full.rev); render(first);
      }
      if (!S) return; const { rev } = Cloud.meta();
      if (same(S, Cloud.read('bloom.base'))) { Cloud.dirty = false; break; }
      const sent = JSON.stringify(S), r = await Cloud.api(`${mine}&rev=eq.${rev}&select=rev`, { method: 'PATCH', body: { data: S, rev: rev + 1, updated_at: new Date().toISOString() }, prefer: 'return=representation' });
      if (r.length) Cloud.keep(sent, rev + 1);       // Nothing came back: another device saved first, so go round again and merge.
    }
    await Cloud.photos(mine);
  },
  /* Photos travel after the planner that mentions them, so an unmentioned one is always safe to remove. */
  async photos(mine) {
    if (!S) return; const used = [...new Set([...S.board, ...S.bucket, ...S.moments, ...S.skin].map(x => x.photo).filter(Boolean))].sort(), key = used.join(); if (Cloud.seen === key) return;
    const there = (await Cloud.api('/rest/v1/photos?select=id')).map(x => x.id), own = k => '/rest/v1/photos?user_id=eq.' + Cloud.session().user.id + '&id=eq.' + encodeURIComponent(k); let missing = false, got = false;
    for (const k of used) {
      if (Photos.url[k] && !there.includes(k)) await Cloud.api('/rest/v1/photos', { method: 'POST', body: { id: k, data: Photos.url[k] }, prefer: 'return=minimal' }).catch(e => { if (e.code !== '23505') throw e; });
      else if (!Photos.url[k]) { const r = there.includes(k) && (await Cloud.api(own(k) + '&select=data'))[0]; if (r && /^data:image\/(jpeg|png|webp);base64,/.test(r.data)) { await Photos.put(k, r.data); got = true; } else missing = true; }
    }
    const spare = there.filter(k => !used.includes(k)); if (spare.length && !Cloud.dirty && ((await Cloud.api(mine + '&select=rev'))[0] || {}).rev === Cloud.meta().rev) for (const k of spare) await Cloud.api(own(k), { method: 'DELETE' });
    if (!missing) Cloud.seen = key; if (got && !Cloud.busy()) render();
  },

  /* ---------- Accounts ---------- */
  WHY: { invalid_credentials: "That email and password don't match.", user_already_exists: 'There is already an account with this email. Log in instead.', email_exists: 'There is already an account with this email. Log in instead.', weak_password: 'Choose a longer or less common password.', email_not_confirmed: 'Open the link in your email first, then log in.', signup_disabled: 'New accounts are closed on this copy of Bloom.', email_address_not_authorized: 'This copy of Bloom cannot send emails yet.', over_email_send_rate_limit: 'Too many emails were sent. Try again in an hour.', over_request_rate_limit: 'Too many tries. Wait a minute and try again.', email_address_invalid: 'That email address does not look right.', validation_failed: 'Check the email and password.' },
  why: e => Cloud.WHY[e.code] || (e instanceof TypeError || /abort|timeout/i.test(e.name) ? 'There is no connection right now. Try again in a moment.' : e.message),
  back: () => location.protocol.startsWith('http') ? '?redirect_to=' + encodeURIComponent(location.origin + location.pathname) : '',

  form(mode) {
    if (!Cloud.on()) return openSheet('<h2 style="margin-bottom:10px">Accounts are not connected yet</h2><p class="soft">This copy of Bloom needs a free database first. The steps are in the file "Set up accounts and phones". Until then, everything is saved on this device.</p>');
    const join = mode === 'join', reset = mode === 'reset', d = $('#dlg'), field = (id, l, t, ac, x = '') => `<div class="f"><label for="${id}">${l}</label><input id="${id}" type="${t}" autocomplete="${ac}" required ${x}></div>`;
    d.oncancel = null; d.innerHTML = `<form novalidate><h2>${join ? 'Create your account' : reset ? 'Reset your password' : 'Log in'}</h2><button type="button" class="ib dlg-x" aria-label="Close">${icon('x')}</button>
      <p class="soft">${join ? (S ? 'Everything you already have here will be saved to your account.' : 'Your planner will be the same on your phone and your computer.') : reset ? "We'll email you a link." : S ? 'Your planner will sync with this device.' : 'Your planner will appear as soon as you log in.'}</p>
      ${field('au-email', 'Email', 'email', 'username', 'inputmode="email" autocapitalize="none"')}${reset ? '' : field('au-pass', join ? 'Password, at least 8 characters' : 'Password', 'password', join ? 'new-password' : 'current-password', 'minlength="8"') + '<label class="chk soft sm" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="au-see" style="accent-color:var(--acc);width:18px;height:18px">Show password</label>'}
      ${join ? `<p class="soft sm">${CLOUD.emails ? '' : "There is no password reset yet, so save this password somewhere safe. "}Only you can see your planner in Bloom. The person who set up this copy could technically open the database behind it.</p>` : ''}
      <p class="err" role="alert" id="au-err"></p><div class="foot">${reset ? '' : `<button type="button" class="link" style="margin-right:auto" id="au-swap">${join ? 'I have an account' : 'Create an account'}</button>`}${!join && !reset && CLOUD.emails ? '<button type="button" class="link" id="au-lost">Forgot?</button>' : ''}<button class="btn">${join ? 'Create account' : reset ? 'Send link' : 'Log in'}</button></div></form>`;
    $('.dlg-x', d).onclick = () => d.close(); if ($('#au-swap')) $('#au-swap').onclick = () => { d.close(); Cloud.form(join ? 'login' : 'join'); }; if ($('#au-lost')) $('#au-lost').onclick = () => { d.close(); Cloud.form('reset'); }; if ($('#au-see')) $('#au-see').onchange = e => { $('#au-pass').type = e.target.checked ? 'text' : 'password'; };
    $('form', d).onsubmit = async ev => {
      ev.preventDefault(); const email = $('#au-email').value.trim(), password = reset ? '' : $('#au-pass').value, err = $('#au-err'), b = $('.foot .btn', d); err.textContent = '';
      if (!/^\S+@\S+\.\S+$/.test(email)) return void (err.textContent = 'Enter your email address.'); if (!reset && (join ? password.length < 8 : !password)) return void (err.textContent = join ? 'Use at least 8 characters.' : 'Enter your password.');
      b.disabled = true; b.textContent = 'One moment…';
      try {
        if (reset) { await Cloud.call('/auth/v1/recover' + Cloud.back(), { method: 'POST', body: { email } }); d.close(); return toast('If that account exists, a link is on its way.'); }
        const r = await Cloud.call(join ? '/auth/v1/signup' + Cloud.back() : '/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } });
        if (!r.access_token) { d.close(); return toast('Check your email and open the link, then log in.'); }
        const o = Cloud.meta().owner; if (S && o && o !== r.user.id) throw new Error("This device still holds someone else's planner. Log out from Settings first, then log in.");
        Cloud.setSession(r); d.close(); await Cloud.arrive();
      } catch (e) { err.textContent = Cloud.why(e); b.disabled = false; b.textContent = join ? 'Create account' : reset ? 'Send link' : 'Log in'; }
    };
    d.showModal(); $('#au-email').focus();
  },
  /* First moments after logging in: bring the planner down, or save this one to the account. */
  async arrive() {
    const me = Cloud.session().user.id, go = async () => { localStorage.setItem('bloom.sync', JSON.stringify({ ...Cloud.meta(), owner: me })); Cloud.dirty = true; Cloud.seen = ''; Cloud.show('saving'); render(); await Cloud.sync(); if (Cloud.state === 'saved') toast(S ? 'Your planner is saved to your account.' : 'Welcome. Set up your planner to begin.'); if (!S) ACT.fresh(); };
    if (Cloud.meta().owner === me || !S) return go();
    let row; try { row = (await Cloud.api('/rest/v1/plans?select=rev&user_id=eq.' + me))[0]; } catch (e) { localStorage.removeItem('bloom.session'); render(); return toast(Cloud.why(e)); }
    if (!row) return go();
    openForm({ cancel: () => { localStorage.removeItem('bloom.session'); render(); toast('Not logged in, so nothing was changed.'); }, title: 'You already have a planner in your account', intro: 'This device also has one. What should happen to it?', fields: [{ k: 'how', l: 'Choose one', t: 'select', v: 'account', o: [['account', "Use my account's planner here"], ['both', 'Combine both into one']] }], saveLabel: 'Continue', save: async o => { if (o.how === 'account') { localStorage.setItem('bloom.v1.before-login', JSON.stringify(S)); S = null; } await go(); } });
  },
  /* Take everything personal off this device. */
  async clear() { clearTimeout(Cloud.timer); Object.keys(localStorage).filter(k => k.startsWith('bloom')).forEach(k => localStorage.removeItem(k)); await Photos.clear().catch(() => {}); Sync.forget(); Cloud.seen = ''; S = null; location.hash = ''; render(true); },
  async logout() {
    if (S && Cloud.state !== 'expired') await Cloud.sync(); const safe = !S || (Cloud.state === 'saved' && !Cloud.dirty);
    openForm({ title: 'Log out of this device?', intro: safe ? 'Your planner is saved in your account. It will be removed from this device until you log in again.' : 'Some recent changes have not reached your account yet. Logging out now will lose them. Connect to the internet first, or download a backup.', fields: safe ? [] : [{ k: 'ok', l: 'Log out anyway and lose them', t: 'check' }], saveLabel: 'Log out', save: async o => { if (!safe && !o.ok) return toast('Still logged in.'); const s = Cloud.session(); await Cloud.clear(); if (s) Cloud.call('/auth/v1/logout?scope=local', { method: 'POST', token: s.access_token }).catch(() => {}); } });
  },
  leave() { openForm({ title: 'Delete your account?', intro: 'This deletes your account, your planner and your photos from every device. It cannot be undone. Download a backup first if you might want it.', fields: [{ k: 'ok', l: 'Type DELETE to confirm', req: 1 }], saveLabel: 'Delete my account', save: async o => { if (o.ok.toUpperCase() !== 'DELETE') return toast('Nothing was deleted.'); try { await Cloud.api('/rest/v1/rpc/delete_account', { method: 'POST', body: {} }); } catch (e) { return toast('Your account was not deleted. ' + Cloud.why(e)); } await Cloud.clear(); toast('Your account is deleted.'); } }); },
  password() { openForm({ title: 'Choose a new password', fields: [{ k: 'p', l: 'New password, at least 8 characters', t: 'password', req: 1 }], save: async o => { if (o.p.length < 8) return toast('Use at least 8 characters. Your password was not changed.'); try { await Cloud.api('/auth/v1/user', { method: 'PUT', body: { password: o.p } }); toast('Your password is changed.'); } catch (e) { toast(Cloud.why(e)); } } }); },

  /* Links in confirmation and reset emails come back with a session in the address. */
  async fromLink() {
    const h = new URLSearchParams(location.hash.slice(1)); if (!Cloud.on() || (!h.get('access_token') && !h.get('error_code'))) return; history.replaceState(null, '', location.pathname);
    if (h.get('error_code')) return toast('That link has expired. Ask for a new one.');
    try { const user = await Cloud.call('/auth/v1/user', { token: h.get('access_token') }); if (S && Cloud.meta().owner && Cloud.meta().owner !== user.id) return toast('Log out first, then open the link again.'); Cloud.setSession({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_in: +h.get('expires_in'), user }); await Cloud.arrive(); if (h.get('type') === 'recovery') Cloud.password(); } catch (e) { toast(Cloud.why(e)); }
  },
  start() {
    if (!Cloud.on()) return; Cloud.fromLink(); const s = Cloud.session(); if (s && Cloud.meta().owner !== s.user.id) Cloud.arrive(); else Cloud.sync();
    setInterval(() => { if (!document.hidden) Cloud.sync(); }, 15000);
    document.addEventListener('visibilitychange', () => Cloud.sync()); addEventListener('online', () => Cloud.sync()); addEventListener('offline', () => Cloud.session() && Cloud.show('offline'));
    addEventListener('storage', e => { if (e.key === 'bloom.session' && !e.newValue !== !e.oldValue) location.reload(); });
  }
};
