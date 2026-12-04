import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/manifest+json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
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
  'href="#main-content"',
  'id="email-feedback"',
  'data-email-encoded="bHN5dW5AdmlwLnFxLmNvbQ=="',
  'id="offline-status"'
];
for (const marker of requiredIndexMarkers) {
  if (!index.includes(marker)) failures.push(`首页缺少标记：${marker}`);
}

if (!/name="robots" content="noindex,follow"/.test(notFound)) failures.push('404 页面缺少 noindex 声明');
if (!manifest.share_target) failures.push('Manifest 缺少 share_target');
if (!manifest.shortcuts?.length) failures.push('Manifest 缺少快捷方式');
if (!manifest.screenshots?.length) failures.push('Manifest 缺少截图');
if (!/lsyun-shell-v47/.test(sw)) failures.push('SW 缓存版本不正确');
if (!/id="bg-canvas" aria-hidden="true"/.test(notFound)) failures.push('404 页面缺少背景动画画布');
if (!/id="ink-canvas" aria-hidden="true"/.test(notFound)) failures.push('404 页面缺少墨色动画画布');
if (!/app\.js\?v=20261204-25/.test(notFound)) failures.push('404 页面未加载首页动画脚本');
if (!/id="offline-status"/.test(notFound)) failures.push('404 页面缺少离线状态提示区域');

const imageFiles = [
  'og-cover-dark.webp',
  'icon-192.webp',
  'icon-512.webp'
];
for (const file of imageFiles) {
  const response = await fetch(`http://127.0.0.1:${port}/${file}`);
  if (!response.ok) failures.push(`图片资源 HTTP ${response.status}: ${file}`);
}

server.close();

if (failures.length) {
  console.error('\n冒烟测试失败：\n' + failures.join('\n'));
  process.exit(1);
}

console.log('Static site smoke test passed: home, 404, manifest, SW and cover assets are reachable.');
