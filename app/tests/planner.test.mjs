import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const executablePath =
  process.env.CHROME_PATH ||
  ['Google Chrome', 'Google Chrome 2']
    .map((name) => '/Applications/' + name + '.app/Contents/MacOS/Google Chrome')
    .find(existsSync);
const serve = async () => {
  const root = resolve('dist');
  const types = {
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.html': 'text/html',
    '.webmanifest': 'application/manifest+json',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
  };
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const path = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
    try {
      assert.ok(path.startsWith(root + sep));
      const bytes = await readFile(path);
      res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream' }).end(bytes);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return server;
};

test('Bloom offline, desktop and phone flows', async (t) => {
  const browser = await chromium.launch({ executablePath });
  const server = await serve();
  t.after(async () => {
    await browser.close();
    server.close();
  });
  const errors = [];
  async function open(url, width) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(20000);
    page.on('pageerror', (err) => errors.push(err.message));
    await page.route('https://**', (r) => r.abort());
    await page.goto(url);
    await page.waitForSelector('h1');
    return page;
  }
  const page = await open(pathToFileURL(resolve('index.html')).href, 1280);
  const click = (act) =>
    page
      .locator('[data-act="' + act + '"]')
      .first()
      .click();
  const save = () => page.getByRole('button', { name: 'Save', exact: true }).click();
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('bloom.v1')));
  await click('fresh');
  await page.fill('#f-name', 'Test & <Bloom>');
  await page.getByRole('button', { name: 'Begin' }).click();
  await page.waitForSelector('.hero');
  await click('newTask');
  await save();
  assert.ok(await page.locator('form .err').count());
  await page.fill('#f-title', 'Read a chapter');
  await save();
  await click('task');
  await page.click('.glass');
  await page.reload();
  await page.waitForSelector('.hero');
  const plan = await read();
  assert.equal(plan.profile.name, 'Test & <Bloom>');
  assert.ok(plan.tasks[0].done);
  assert.equal(Object.values(plan.health)[0].water, 0.25);
  const button = (p, name) => p.getByRole('button', { name, exact: true }).click();
  const nextYear = new Date().getFullYear() + 1;
  await button(page, 'Add exam');
  assert.equal(await page.inputValue('#f-kind'), 'exam');
  await page.fill('#f-title', 'Algorithms final');
  await page.fill('#f-date', nextYear + '-03-10');
  await save();
  await button(page, 'Bloom assistant');
  const add = 'Maths quiz 18 February ' + nextYear + ' at 3 pm';
  await page.fill('.assistant textarea', add + '\nBCSE206L assignment due tomorrow');
  await button(page, 'Review dates');
  assert.equal((await read()).due.length, 1);
  await button(page, 'Save 2 dates');
  assert.equal((await read()).due.length, 3);
  const height = (selector) => page.locator(selector).evaluate((el) => el.offsetHeight);
  const waterHeight = await height('.spotlight .water');
  const checkAgenda = async (browserPage) => {
    const list = browserPage.locator('.agenda .list');
    assert.equal(
      await browserPage.locator('.agenda').evaluate((el) => el.offsetHeight),
      await browserPage.locator('.spotlight .water').evaluate((el) => el.offsetHeight),
    );
    assert.ok(
      await list.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
        return el.scrollTop > 0;
      }),
    );
  };
  await checkAgenda(page);
  await button(page, 'Quizzes 1');
  assert.equal(await height('.agenda'), waterHeight);
  assert.equal(await height('.spotlight .water'), waterHeight);
  await button(page, 'Next');
  assert.equal(await height('.spotlight .water'), waterHeight);
  await button(page, 'Bloom assistant');
  await page.fill('.assistant textarea', add);
  await button(page, 'Review dates');
  await button(page, 'Save 1 date');
  await page.waitForSelector('.assistant [role=alert]');
  await page.fill('.assistant textarea', 'Move Maths quiz to 19 February ' + nextYear);
  await button(page, 'Review dates');
  await button(page, 'Save 1 date');
  assert.equal((await read()).due.find((x) => x.kind === 'quiz').date, nextYear + '-02-19');
  await button(page, 'Reminders');
  await button(page, 'In-app only');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('bloom.reminders')).enabled), true);
  const ics = page.waitForEvent('download');
  await button(page, 'Export calendar alerts (.ics)');
  assert.match(await readFile(await (await ics).path(), 'utf8'), /Maths quiz/);
  await page.click('#dlg .dlg-x');
  if (process.env.BLOOM_SCREENSHOTS) await page.screenshot({ path: '/private/tmp/bloom-wide.png' });
  await page.click('.side a[href="#settings"]');
  await click('editPages');
  await page.waitForSelector('#dlg .arr');
  await page.click('#dlg .dlg-x');
  await click('account');
  await page.waitForSelector('#dlg h2');
  await page.click('#dlg .dlg-x');
  const download = page.waitForEvent('download');
  await click('backup');
  const backup = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  assert.equal(backup.tasks[0].title, 'Read a chapter');
  const phone = await open('http://127.0.0.1:' + server.address().port + '/', 390);
  await phone.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await phone.click('[data-act=restore]');
  await phone.setInputFiles('#file', {
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await phone.waitForSelector('.hero');
  if (process.env.BLOOM_SCREENSHOTS) await phone.waitForSelector('#toast:not(.on)');
  if (process.env.BLOOM_SCREENSHOTS) await phone.screenshot({ path: '/private/tmp/bloom-phone.png' });
  await checkAgenda(phone);
  await button(phone, 'Add quiz');
  assert.equal(await phone.inputValue('#f-kind'), 'quiz');
  await phone.click('#dlg .dlg-x');
  await button(phone, 'Bloom assistant');
  await phone.fill('.assistant textarea', 'Data quiz tomorrow at 10 am');
  await button(phone, 'Review dates');
  assert.ok(
    await phone.evaluate(
      () => document.querySelector('#dlg').scrollWidth <= document.querySelector('#dlg').clientWidth + 1,
    ),
  );
  await button(phone, 'Save 1 date');
  await button(phone, 'Quizzes 2');
  assert.match(await phone.locator('.agenda').innerText(), /Data quiz/);
  await phone.context().grantPermissions(['notifications']);
  await button(phone, 'Reminders');
  await button(phone, 'Enable device alerts');
  await phone.waitForFunction(() => JSON.parse(localStorage.getItem('bloom.reminders'))?.system);
  await phone.waitForFunction(async () =>
    (await (await navigator.serviceWorker.ready).getNotifications()).some((n) => n.tag === 'bloom-test'),
  );
  await phone.click('#dlg .dlg-x');
  await phone.click('.tabs [data-act=more]');
  await phone.click('#dlg a[href="#journal"]');
  await phone.click('[data-act=newEntry]');
  await phone.fill('#f-a', 'Morning walk');
  await phone.getByRole('button', { name: 'Save', exact: true }).click();
  await phone.waitForSelector('#jlist article');
  await phone.fill('input[type=search]', 'xyz');
  assert.equal(await phone.locator('#jlist article').count(), 0);
  await phone.fill('input[type=search]', 'walk');
  assert.equal(await phone.locator('#jlist article').count(), 1);
  for (const key of [
    'home',
    'vision',
    'goals',
    'goal/sample',
    'habits',
    'day',
    'week',
    'month',
    'college',
    'study',
    'focus',
    'career',
    'garden',
    'money',
    'health',
    'bucket',
    'journal',
    'wins',
    'insights',
    'settings',
    'hard',
  ]) {
    await phone.evaluate((hash) => (location.hash = hash), key);
    await phone.waitForFunction(
      (k) =>
        k === 'hard'
          ? document.querySelector('.hardday')
          : document.querySelector('.side .nav[aria-current=page]')?.hash ===
            '#' + (k.startsWith('goal/') ? 'goals' : k),
      key,
    );
    assert.doesNotMatch(
      await phone.locator('body').innerText(),
      /Something went wrong|\[object Object\]/,
      key,
    );
    assert.ok(
      await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      key + ' overflows',
    );
  }
  await phone.context().setOffline(true);
  await phone.reload();
  await phone.waitForSelector('.hardday');
  await phone.click('.hardday a[href="#home"]');
  await phone.waitForSelector('.hero');
  assert.equal(await phone.locator('[data-act=task]').first().getAttribute('aria-checked'), 'true');
  assert.deepEqual(errors, []);
});

test('study, OCR, focus and private health on mobile', async (t) => {
  const browser = await chromium.launch({ executablePath });
  const server = await serve();
  t.after(async () => {
    await browser.close();
    server.close();
  });
  const p = await browser.newPage({ viewport: { width: 375, height: 810 }, reducedMotion: 'reduce' });
  p.setDefaultTimeout(7000);
  p.on('pageerror', (err) => console.error(err.message));
  p.on('console', (msg) => {
    if (['error', 'warning'].includes(msg.type()) && !msg.text().includes('Failed to load resource'))
      console.log(msg.text().slice(0, 220));
  });
  await p.route('https://**', (r) => r.abort());
  await p.goto('http://127.0.0.1:' + server.address().port + '/');
  const tap = async (el) => {
    await el.evaluate((node) => node.scrollIntoView({ block: 'center' }));
    await el.click();
  };
  const click = (name) => tap(p.getByRole('button', { name, exact: true }).first());
  const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('bloom.v1')));
  const go = (key) => p.evaluate((key) => (location.hash = key), key);
  await p.click('[data-act=fresh]');
  await p.fill('#f-name', 'Sample');
  await click('Begin');
  await p.waitForSelector('.hero');
  await go('study');
  await click('Add course');
  await p.fill('#f-code', 'TEST101');
  await p.fill('#f-name', 'Algorithms');
  await click('Save');
  await tap(p.locator('summary').filter({ hasText: 'TEST101' }));
  await click('Attended');
  assert.equal((await state()).marks.TEST101.present, 1);
  await go('home');
  await click('Bloom assistant');
  await p.fill('.assistant textarea', 'I scored 42/50 in CAT 1');
  await click('Review request');
  await click('TEST101 · Algorithms');
  assert.equal(await p.inputValue('#f-s0'), '42');
  await click('Save');
  assert.equal((await state()).marks.TEST101.s0, 42);
  await click('Bloom assistant');
  await p.locator('.assistant summary').click();
  const img = await p.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 850;
    c.height = 110;
    const g = c.getContext('2d');
    g.fillStyle = 'white';
    g.fillRect(0, 0, 850, 110);
    g.fillStyle = 'black';
    g.font = '48px Arial';
    g.fillText('Maths exam 22 March 2031', 22, 70);
    return c.toDataURL().split(',')[1];
  });
  await p.setInputFiles('.assistant input[type=file]', {
    name: 'exam.png',
    mimeType: 'image/png',
    buffer: Buffer.from(img, 'base64'),
  });
  await p.waitForFunction(
    () =>
      document.querySelector('.assistant textarea').value.length > 0 ||
      document.querySelector('.assistant [role=status]').textContent.includes('failed'),
    null,
    { timeout: 16000 },
  );
  await click('Review dates');
  await click('Save 1 date');
  assert.ok((await state()).due.some((x) => x.date === '2031-03-22'));
  await go('focus');
  await click('Start focus');
  await click('Pause');
  assert.ok((await state()).timer.left > 0);
  await click('Resume');
  await click('Cancel');
  await go('health');
  await click('Log daily care');
  await p.fill('#f-protein', '78');
  await click('Save');
  await p.locator('summary').filter({ hasText: 'Private period' }).click();
  await p.locator('label').filter({ hasText: 'Period on' }).click();
  assert.ok(await p.evaluate(() => localStorage.getItem('bloom.cycle.local')?.length > 2));
  assert.equal(JSON.stringify(await state()).includes('cycle.local'), false);
  await go('career');
  await click('Add problem');
  await p.fill('#f-title', 'Two Sum');
  await p.fill('#f-topic', 'Arrays');
  await click('Save');
  assert.equal((await state()).problems[0].topic, 'Arrays');
  await go('garden');
  await click('Write a letter');
  await p.fill('#f-title', 'Future');
  await p.fill('#f-body', 'Hidden until later');
  await click('Save');
  assert.doesNotMatch(await p.locator('body').innerText(), /Hidden until later/);
});

test('Bloom percentage stays live with motion, linked tasks, another tab and reload', async (t) => {
  const browser = await chromium.launch({ executablePath });
  const server = await serve();
  t.after(async () => {
    await browser.close();
    server.close();
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'no-preference',
  });
  await context.route('https://**', (r) => r.abort());
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const home = await context.newPage();
  await home.goto(url);
  await home.evaluate(() => {
    const now = new Date();
    const today = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');
    localStorage.setItem(
      'bloom.v1',
      JSON.stringify({
        app: 'bloom',
        v: 1,
        goals: [
          {
            id: 'books',
            title: 'Read',
            actions: [
              {
                id: 'pages',
                title: 'Pages',
                type: 'count',
                target: 10000,
                start: 0,
                entries: [{ id: 'base', n: 2000, date: today }],
              },
            ],
          },
        ],
        tasks: [1, 1000].map((n) => ({
          id: 'task' + n,
          title: 'Read ' + n,
          date: today,
          scope: 'day',
          link: { goalId: 'books', actionId: 'pages', amount: n },
        })),
      }),
    );
  });
  await home.reload();

  const insights = await context.newPage();
  await insights.goto(url + '#insights');
  const branch = home.locator('.branch-top .big');
  const stats = insights.locator('.stats .big').first();
  const check = async (expected) => {
    for (const which of [branch, stats]) {
      await which
        .page()
        .waitForFunction(
          ({ selector, expected }) => document.querySelector(selector)?.textContent === expected,
          { selector: which === branch ? '.branch-top .big' : '.stats .big', expected },
          { timeout: 3000 },
        );
      assert.equal(await which.textContent(), expected);
    }
  };

  await check('20%');
  const change = async (n, expected) => {
    await home.locator('[data-act=task][data-a=task' + n + ']').click();
    await insights.waitForFunction(
      (n) => !!JSON.parse(localStorage.getItem('bloom.v1')).tasks.find((task) => task.id === 'task' + n).done,
      n,
    );

    await check(expected);
  };
  await change(1000, '30%');
  await change(1, '30.01%');
  await Promise.all([home.reload(), insights.reload()]);

  await check('30.01%');
  await home.locator('[data-act=task][data-a=task1]').click();

  await check('30%');
});

test('account sync moves a local plan to an independent phone and merges offline changes', async (t) => {
  const { build } = await import('esbuild');
  const { outputFiles } = await build({
    entryPoints: ['js/main.jsx'],
    bundle: true,
    write: false,
    format: 'iife',
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.BLOOM_SUPABASE_URL': '"https://sample.supabase.co"',
      'process.env.BLOOM_PUBLISHABLE_KEY': '"sample-key"',
      'process.env.BLOOM_PUSH_PUBLIC': '""',
    },
  });
  const browser = await chromium.launch({ executablePath });
  const server = await serve();
  t.after(async () => {
    await browser.close();
    server.close();
  });
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const user = { id: 'example', email: 'test@example.org' };
  let row;
  async function device(width) {
    const p = await browser.newPage({
      viewport: { width, height: 850 },
      serviceWorkers: 'block',
      reducedMotion: 'reduce',
    });
    p.setDefaultTimeout(12000);
    await p.route('**/*', async (route) => {
      const req = route.request(),
        u = new URL(req.url());
      if (u.pathname === '/build/bloom.js')
        return route.fulfill({ contentType: 'text/javascript', body: outputFiles[0].text });
      if (u.origin === new URL(url).origin) return route.continue();
      if (u.hostname !== 'sample.supabase.co') return route.abort();
      if (!(await p.evaluate(() => navigator.onLine))) return route.abort();
      const reply = (json, status = 200) =>
        route.fulfill({ json, status, headers: { 'Access-Control-Allow-Origin': '*' } });
      if (req.headers().apikey !== 'sample-key') return reply({}, 403);
      if (u.pathname.startsWith('/auth/v1/'))
        return reply({ access_token: 'sample', refresh_token: 'test', user });
      if (req.headers().authorization !== 'Bearer sample') return reply({}, 401);
      if (u.pathname === '/rest/v1/photos') return reply([]);
      if (u.pathname !== '/rest/v1/plans') return reply({}, 404);
      if (req.method() === 'POST') {
        if (row) return reply({ code: '23505' }, 409);
        row = req.postDataJSON();
        return reply({}, 201);
      }
      if (req.method() === 'PATCH') {
        if (u.searchParams.get('rev') !== 'eq.' + row.rev) return reply([]);
        row = req.postDataJSON();
        return reply([{ rev: row.rev }]);
      }
      return reply(!row ? [] : u.searchParams.get('select') === 'rev' ? [{ rev: row.rev }] : [row]);
    });
    await p.goto(url);
    return p;
  }
  const login = async (p, mode) => {
    await p.locator('[data-act=account][data-a=' + mode + ']').click();
    await p.fill('#au-email', user.email);
    await p.fill('#au-pass', 'synthetic-test-only');
    await p.locator('#dlg .foot .btn').click();
    await p.waitForFunction(() => localStorage.getItem('bloom.base'));
  };
  const laptop = await device(1200);
  await laptop.click('[data-act=fresh]');
  await laptop.fill('#f-name', 'My planner');
  await laptop.getByRole('button', { name: 'Begin' }).click();
  await laptop.waitForSelector('.hero');
  await laptop.click('.glass');
  await laptop.evaluate(() => (location.hash = 'settings'));
  await login(laptop, 'join');
  assert.equal(row.data.profile.name, 'My planner');
  const phone = await device(375);
  await login(phone, 'login');
  const water = (key) => Object.values(JSON.parse(localStorage.getItem(key)).health)[0]?.water;
  assert.equal(await phone.evaluate(water, 'bloom.v1'), 0.25);
  await phone.context().setOffline(true);
  await phone.click('.glass');
  await laptop.evaluate(() => (location.hash = 'home'));
  await laptop.click('.glass');
  await laptop.waitForFunction(
    () => Object.values(JSON.parse(localStorage.getItem('bloom.base')).health)[0].water === 0.5,
  );
  await phone.context().setOffline(false);
  await phone.waitForFunction(
    () => Object.values(JSON.parse(localStorage.getItem('bloom.base')).health)[0].water === 0.75,
  );
  await laptop.evaluate(() => (location.hash = 'settings'));
  await laptop.click('[data-act=syncCloud]');
  await laptop.waitForFunction(
    () => Object.values(JSON.parse(localStorage.getItem('bloom.v1')).health)[0].water === 0.75,
  );
  assert.equal(Object.values(row.data.health)[0].water, 0.75);
  // A device can still have the correct revision after the local plan has gone.
  // Reload must restore it, not offer an empty planner that could replace it.
  await phone.evaluate(() => localStorage.removeItem('bloom.v1'));
  await phone.reload();
  await phone.waitForSelector('.hero');
  assert.equal(await phone.evaluate(water, 'bloom.v1'), 0.75);
});

test('mobile Google, email verification, recovery, and unrequested login links', async (t) => {
  const { build } = await import('esbuild');
  const { outputFiles } = await build({
    entryPoints: ['js/main.jsx'],
    bundle: true,
    write: false,
    format: 'iife',
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.BLOOM_SUPABASE_URL': '"https://sample.supabase.co"',
      'process.env.BLOOM_PUBLISHABLE_KEY': '"sample-key"',
      'process.env.BLOOM_PUSH_PUBLIC': '""',
    },
  });
  const browser = await chromium.launch({ executablePath });
  const server = await serve();
  t.after(async () => {
    await browser.close();
    server.close();
  });
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  const email = 'person@example.org';
  const page = await browser.newPage({
    viewport: { width: 375, height: 812 },
    serviceWorkers: 'block',
    isMobile: true,
  });
  page.setDefaultTimeout(6000);
  const proof = [],
    errors = [];
  let registrations = 0,
    recoveries = 0,
    updated = false;
  page.on('pageerror', (err) => errors.push(err.message));
  await page.route('**/*', async (route) => {
    const req = route.request(),
      u = new URL(req.url());
    const respond = (json, status = 200) =>
      route.fulfill({ json, status, headers: { 'Access-Control-Allow-Origin': '*' } });
    if (u.pathname === '/build/bloom.js')
      return route.fulfill({ body: outputFiles[0].text, contentType: 'text/javascript' });
    if (u.pathname === '/.netlify/identity/settings')
      return respond({ external: { email: true, google: true }, autoconfirm: false, disable_signup: false });
    if (u.pathname === '/.netlify/identity/signup') {
      registrations++;
      assert.equal(req.postDataJSON().email, email);
      return registrations === 1
        ? respond({ email })
        : respond({ msg: 'A user with this email address has already been registered' }, 400);
    }
    if (u.pathname === '/.netlify/identity/recover') {
      recoveries++;
      return respond({});
    }
    if (u.pathname === '/.netlify/identity/authorize') {
      assert.equal(u.searchParams.get('provider'), 'google');
      return route.fulfill({
        status: 302,
        headers: { location: url + '#access_token=google-test&refresh_token=other' },
        body: '',
      });
    }
    if (u.pathname === '/.netlify/functions/session') {
      proof.push(req.postDataJSON());
      return respond({ access_token: 'verified', refresh_token: 'refresh', user: { id: 'planner', email } });
    }
    if (u.origin === new URL(url).origin) return route.continue();
    if (u.hostname !== 'sample.supabase.co') return route.abort();
    if (u.pathname === '/auth/v1/user' && req.method() === 'PUT') {
      updated =
        req.headers().authorization === 'Bearer verified' &&
        req.postDataJSON().password === 'new-test-password';
      return respond({ id: 'planner', email });
    }
    return respond([]);
  });
  const click = (name) => page.getByRole('button', { name, exact: true }).click();
  await page.goto(url + '#access_token=unsolicited');
  await page.getByText('Start Google sign-in from Bloom on this device.').waitFor();
  assert.equal(proof.length, 0);
  await click('Create account');
  assert.equal(await page.locator('#au-pass').count(), 0);
  await page.fill('#au-email', email);
  await click('Send link');
  await page.getByText('Check your inbox').waitFor();
  await page.goto(url + '#confirmation_token=confirm-test');
  await page.locator('#au-new').waitFor();
  assert.equal(page.url(), url);
  await click('Cancel');
  assert.equal(await page.evaluate(() => localStorage.getItem('bloom.session')), null);
  await click('Log in');
  await click('Forgot password?');
  await page.fill('#au-email', email);
  await click('Send link');
  await page.getByText('Check your inbox').waitFor();
  assert.equal(recoveries, 1);
  await page.goto(url + '#recovery_token=recover-test');
  await page.locator('#au-new').waitFor();
  await click('Cancel');
  await click('Log in');
  await click('Continue with Google');
  await page.getByText('Continue to Bloom').waitFor();
  assert.equal(page.url(), url);
  assert.equal(await page.evaluate(() => localStorage.getItem('bloom.session')), null);
  await click('Cancel');
  assert.deepEqual(proof, [
    { type: 'signup', token: 'confirm-test' },
    { type: 'recovery', token: 'recover-test' },
    { type: 'google', token: 'google-test' },
  ]);
  await page.goto(url + '#confirmation_token=another-test');
  await page.fill('#au-new', 'new-test-password');
  await click('Save and log in');
  await page.waitForSelector('#f-name');
  assert.ok(updated);
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.getItem('bloom.session')).user.email),
    email,
  );
  assert.deepEqual(errors, []);
});
