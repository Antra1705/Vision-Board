import test from 'node:test';
import assert from 'node:assert/strict';
import { estimate, attendance, defaults, free } from '../js/academics.js';
test('project weighted marks without pretending blanks are zeros', () => {
  const r = { ...defaults, s0: 42, s1: 44, s2: 90, s3: 95 };
  assert.equal(estimate(r, 'S').needed, 92);
  assert.equal(estimate(r, 'A').grade, 'A');
  assert.equal(estimate({ ...r, s1: '' }, 'A').needed, null);
  assert.equal(estimate({ ...r, s1: 0 }, 'A').weight, 60);
  assert.ok(estimate({ ...r, w1: 0 }, 'A').error);
  assert.ok(estimate({ ...r, s0: 51 }, 'A').error);
  assert.match(attendance({ ...defaults, total: 20, present: 18 }), /4 can/);
  assert.match(attendance({ ...defaults, total: 20, present: 14 }), /next 4/);
  assert.deepEqual(
    free(
      [
        [480, 530],
        [575, 620],
      ],
      480,
      675,
    ),
    ['08:50', '10:20'],
  );
});

test('partial DA is weighted and can be overridden', () => {
  const r = { ...defaults, w0: 0, w1: 0, w2: 100, w3: 0, w4: 0 };
  assert.equal(estimate(r, 'S', { points: 9, weight: 10 }).grade, 'S');
  assert.equal(estimate({ ...r, s2: 60 }, 'S', { points: 9, weight: 10 }).grade, 'C');
});

test('profile summaries discard unrelated response fields', async (t) => {
  const { default: progress } = await import('../netlify/functions/progress.mjs');
  const request = (platform, handle = 'sample') =>
    new Request('https://example.org', { method: 'POST', body: JSON.stringify({ platform, handle }) });
  t.mock.method(globalThis, 'fetch', async (url) =>
    Response.json(
      url.includes('github')
        ? { total_count: 3, items: [{ title: 'Docs', private: 'omit' }] }
        : {
            data: {
              matchedUser: {
                submitStats: {
                  acSubmissionNum: [
                    { difficulty: 'All', count: 10 },
                    { difficulty: 'Easy', count: 4 },
                  ],
                },
              },
            },
          },
    ),
  );
  assert.deepEqual(await (await progress(request('github'))).json(), { total: 3, details: ['Docs'] });
  assert.deepEqual(await (await progress(request('leetcode'))).json(), { total: 10, details: ['Easy 4'] });
  assert.equal((await progress(request('github', 'invalid?'))).status, 400);
});
