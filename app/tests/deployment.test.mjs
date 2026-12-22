import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

test('Netlify production requires account sync and keeps function secrets out of the app', async (t) => {
  const cwd = await mkdtemp(join(tmpdir(), 'bloom-build-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  for (const path of [
    'node_modules',
    'js',
    'icons',
    'css',
    'index.html',
    'Bloom.js',
    'manifest.webmanifest',
    'sw.js',
  ])
    await symlink(resolve(path), join(cwd, path));

  const url = 'https://sample.supabase.co';
  const publishable = 'sb_publishable_example';
  const secret = 'sb_secret_test_server_only';
  const privateKey = 'test_private_push_key';
  function build(endpoint, key) {
    return spawnSync(process.execPath, [resolve('build.mjs')], {
      cwd,
      encoding: 'utf8',
      env: {
        ...process.env,
        NETLIFY: 'true',
        CONTEXT: 'production',
        BLOOM_SUPABASE_URL: endpoint,
        BLOOM_PUBLISHABLE_KEY: key,
        BLOOM_SERVICE_KEY: secret,
        BLOOM_PUSH_PRIVATE: privateKey,
        BLOOM_PUSH_PUBLIC: 'test_public_push_key',
      },
    });
  }
  for (const [endpoint, key] of [
    ['', ''],
    [url, ''],
    ['', publishable],
    [url, secret],
    ['http://sample.supabase.co', publishable],
  ]) {
    const failed = build(endpoint, key);
    assert.notEqual(failed.status, 0);
    assert.ok(!failed.stderr.includes(secret));
  }
  const production = build(url + '/', publishable);
  assert.equal(production.status, 0, production.stderr);
  const bundle = await readFile(join(cwd, 'dist/build/bloom.js'), 'utf8');
  for (const value of [url, publishable, 'test_public_push_key']) assert.ok(bundle.includes(value));
  for (const value of [secret, privateKey]) assert.ok(!bundle.includes(value));
});
