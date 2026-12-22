import * as esbuild from 'esbuild';
import { readFile, writeFile, cp, watch } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const serving = process.argv.includes('--serve');
const cloudURL = process.env.BLOOM_SUPABASE_URL?.trim().replace(/\/+$/, '') || '';
const cloudKey = process.env.BLOOM_PUBLISHABLE_KEY?.trim() || '';
// Local-only builds are useful offline. A hosted production build must support sync.
if (
  Boolean(cloudURL) !== Boolean(cloudKey) ||
  (process.env.NETLIFY === 'true' && process.env.CONTEXT === 'production' && !cloudKey)
) {
  throw new Error('Set both BLOOM_SUPABASE_URL and BLOOM_PUBLISHABLE_KEY before deploying Bloom.');
}
if (cloudKey && !/^sb_publishable_[a-zA-Z0-9_-]+$/.test(cloudKey)) {
  throw new Error(
    'Use a Supabase publishable key for the browser build. Server keys must stay in Functions.',
  );
}
if (cloudURL && !/^https:\/\/[a-z0-9.-]+$/i.test(cloudURL)) {
  throw new Error('BLOOM_SUPABASE_URL must be the HTTPS project origin.');
}
const bundle = 'build/bloom.js';
const files = [
  'index.html',
  'Bloom.js',
  'css/app.css',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  bundle,
];

// Keep a classic bundle beside index.html for the private file:// launcher.
// Only allowlisted assets are copied into the hosted site.
async function publish() {
  for (const asset of [
    'tesseract.js/dist/worker.min.js',
    'tesseract.js-core/tesseract-core-lstm.wasm.js',
    '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
  ])
    await cp('node_modules/' + asset, 'dist/ocr/' + asset.split('/').pop());
  const hash = createHash('sha256');
  for (const file of files.slice(0, -1)) {
    const bytes = await readFile(file);
    hash.update(bytes);
    await cp(file, 'dist/' + file);
  }
  if (!serving) await cp(bundle, 'dist/' + bundle);
  hash.update(await readFile('dist/' + bundle));
  const worker = await readFile('sw.js', 'utf8');
  const version = hash.update(worker).digest('hex').slice(0, 16);
  await writeFile('dist/sw.js', worker.replace('bloom-local', 'bloom-' + version));
}
const options = {
  entryPoints: ['js/main.jsx'],
  outfile: serving ? 'dist/' + bundle : bundle,
  bundle: true,
  format: 'iife',
  target: ['es2022', 'safari16'],
  minify: !serving,
  define: {
    'process.env.BLOOM_PUSH_PUBLIC': JSON.stringify(process.env.BLOOM_PUSH_PUBLIC || ''),
    'process.env.BLOOM_SUPABASE_URL': JSON.stringify(cloudURL),
    'process.env.BLOOM_PUBLISHABLE_KEY': JSON.stringify(cloudKey),
    'process.env.NODE_ENV': JSON.stringify(serving ? 'development' : 'production'),
  },
  plugins: [
    {
      name: 'publish',
      setup(build) {
        build.onEnd(async (result) => {
          if (!result.errors.length) await publish();
        });
      },
    },
  ],
};
if (serving) {
  const context = await esbuild.context(options);
  await context.rebuild();
  await context.watch();
  const server = await context.serve({
    host: '127.0.0.1',
    port: 5173,
    servedir: 'dist',
  });
  console.log('Bloom is running at http://127.0.0.1:' + server.port);
  await Promise.all(
    [...files.slice(0, -1), 'sw.js'].map(async (path) => {
      for await (const change of watch(path)) await context.rebuild();
    }),
  );
} else await esbuild.build(options);
