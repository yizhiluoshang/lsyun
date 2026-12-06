import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf'
};

const server = http.createServer((request, response) => {
  const urlPath = decodeURIComponent(request.url.split('?')[0]);
  const safePath = urlPath === '/' ? '/index.html' : urlPath;
  const fullPath = path.join(root, safePath);
  if (!fs.existsSync(fullPath)) {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }
  const extension = path.extname(fullPath);
  response.writeHead(200, { 'Content-Type': mimeTypes[extension] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(response);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const failures = [];

async function getText(file) {
  const response = await fetch(`http://127.0.0.1:${port}/${file}`);
  if (!response.ok) failures.push(`HTTP ${response.status}: ${file}`);
  return response.text();
}

const index = await getText('index.html');
const notFound = await getText('404.html');
const manifest = JSON.parse(await getText('manifest.webmanifest'));
const sw = await getText('sw.js');

const requiredIndexMarkers = [
  '<title>一只落殇</title>',
  'id="email-feedback"',
  'data-email-encoded="bHN5dW5AdmlwLnFxLmNvbQ=="',
  'id="offline-status"'
];
for (const marker of requiredIndexMarkers) {
  if (!index.includes(marker)) failures.push(`Home page missing marker: ${marker}`);
}

if (!/name="robots" content="noindex,follow"/.test(notFound)) failures.push('404 page is missing the noindex declaration');
if (!manifest.share_target) failures.push('Manifest is missing share_target');
if (!manifest.shortcuts?.length) failures.push('Manifest is missing shortcuts');
if (!manifest.screenshots?.length) failures.push('Manifest is missing screenshots');
if (!/lsyun-shell-v56/.test(sw)) failures.push('SW cache version is incorrect');
if (!/id="bg-canvas" aria-hidden="true"/.test(notFound)) failures.push('404 page is missing the background animation canvas');
if (!/id="ink-canvas" aria-hidden="true"/.test(notFound)) failures.push('404 page is missing the ink animation canvas');
if (!/app\.js/.test(notFound)) failures.push('404 page does not load the home animation script');
if (!/id="offline-status"/.test(notFound)) failures.push('404 page is missing the offline status area');

const imageFiles = [
  'og-cover-dark.webp',
  'icon-192.webp',
  'icon-512.webp'
];
for (const file of imageFiles) {
  const response = await fetch(`http://127.0.0.1:${port}/${file}`);
  if (!response.ok) failures.push(`Image resource HTTP ${response.status}: ${file}`);
}

server.close();

if (failures.length) {
  console.error('\nSmoke test failed:\n' + failures.join('\n'));
  process.exit(1);
}

console.log('Static site smoke test passed: home, 404, manifest, SW and cover assets are reachable.');
