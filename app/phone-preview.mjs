// Temporary same-Wi-Fi preview. Serve a fixed set of build outputs, never the workspace.
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
const ip = networkInterfaces().en0?.find((a) => a.family === 'IPv4')?.address;
if (!ip || !/^192\.168\./.test(ip)) throw Error('Use a private Wi-Fi address.');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.gz': 'application/octet-stream',
};
const files = new Map();
for (const file of [
  'index.html',
  'css/app.css',
  'manifest.webmanifest',
  'build/bloom.js',
  'sw.js',
  'Bloom.js',
  'icons/icon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'ocr/eng.traineddata.gz',
  'ocr/tesseract-core-lstm.wasm.js',
  'ocr/worker.min.js',
]) {
  files.set('/' + file, {
    bytes: await readFile(new URL('dist/' + file, import.meta.url)),
    type: types[extname(file)],
  });
}
files.set('/', files.get('/index.html'));
const port = 4173;
const server = createServer((req, res) => {
  const file = files.get(req.url.split('?')[0]);
  if (req.headers.host !== ip + ':' + port || !file || !['GET', 'HEAD'].includes(req.method))
    return res.writeHead(404).end();
  res
    .writeHead(200, {
      'Content-Type': file.type,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    })
    .end(file.bytes);
});
server.listen(port, ip, () =>
  console.log(
    'Bloom preview http://' +
      ip +
      ':' +
      port +
      '/ until ' +
      new Date(Date.now() + 3600000).toLocaleTimeString(),
  ),
);
setTimeout(() => server.close(), 3600000).unref();
