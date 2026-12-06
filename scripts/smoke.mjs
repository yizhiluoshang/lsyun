import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const failures = [];
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const exists = (file) => fs.existsSync(path.join(root, file));

const html = read('index.html');
const notFound = read('404.html');
const manifest = read('manifest.webmanifest');
const sw = read('sw.js');
const cover = path.join(root, 'og-cover.jpg');
const coverWebp = path.join(root, 'og-cover.webp');
const coverDark = path.join(root, 'og-cover-dark.webp');
const coverStats = [cover, coverWebp, coverDark].filter(exists).map((file) => fs.statSync(file).size);

if (!/<html lang="zh-CN">/.test(html)) failures.push('首页缺少中文语言标记');
if (!/<meta name="viewport"/.test(html)) failures.push('首页缺少移动端视口元信息');
if (!/<meta name="description"/.test(html)) failures.push('首页缺少页面描述');
if (!/<meta name="theme-color"/.test(html)) failures.push('首页缺少主题色元信息');
if (!/id="contactLink"/.test(html)) failures.push('首页缺少联系邮箱入口');
if (!/id="bg-canvas" aria-hidden="true"/.test(html)) failures.push('首页缺少背景动画画布');
if (!/id="ink-canvas" aria-hidden="true"/.test(html)) failures.push('首页缺少墨色动画画布');
if (!/application\/ld\+json/.test(html)) failures.push('首页缺少结构化数据脚本');
if (!/lsyun-shell-v53/.test(sw)) failures.push('SW 缓存版本不正确');
if (!/id="bg-canvas" aria-hidden="true"/.test(notFound)) failures.push('404 页面缺少背景动画画布');
if (!/id="ink-canvas" aria-hidden="true"/.test(notFound)) failures.push('404 页面缺少墨色动画画布');
if (!/app\.js\?v=20261204-31/.test(notFound)) failures.push('404 页面未加载首页动画脚本');
if (!/"name"\s*:\s*"一只落殇"/.test(manifest)) failures.push('Manifest 站点名称不正确');
if (coverStats.some((size) => size <= 0)) failures.push('封面文件存在空文件');
if (coverStats.length < 3) failures.push('浅色 JPEG、浅色 WebP 与深色 WebP 封面未全部存在');
if (!exists('robots.txt') || !exists('sitemap.xml')) failures.push('SEO 基础文件缺失');
if (manifest.includes('install')) failures.push('Manifest 不应保留已移除的安装快捷方式');
if (html.includes('share_target')) failures.push('HTML 不应引用已移除的分享清单');

if (failures.length) {
  console.error('\n静态站点冒烟测试失败：\n' + failures.join('\n'));
  process.exit(1);
}

const server = http.createServer((request, response) => {
  const urlPath = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
  const file = urlPath === '/' ? 'index.html' : urlPath.slice(1);
  const filePath = path.join(root, file);
  if (!filePath.startsWith(root) || !exists(file)) {
    response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end(notFound);
    return;
  }
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(fs.readFileSync(filePath));
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const fetchText = async (url) => {
  const response = await fetch(url);
  return { status: response.status, text: await response.text() };
};

const [home, missing] = await Promise.all([
  fetchText(`http://127.0.0.1:${port}/`),
  fetchText(`http://127.0.0.1:${port}/missing-page`)
]);

server.close();

if (home.status !== 200 || !home.text.includes('一只落殇')) failures.push('首页 HTTP 响应内容不正确');
if (missing.status !== 404 || !missing.text.includes('页面没有找到')) failures.push('404 HTTP 响应内容不正确');

if (failures.length) {
  console.error('\nHTTP 冒烟测试失败：\n' + failures.join('\n'));
  process.exit(1);
}

console.log('Static HTML, 404, Manifest, Service Worker, cover assets and HTTP smoke checks passed.');
