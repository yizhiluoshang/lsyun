import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const files = ['index.html', '404.html'];
const failures = [];

function read(file) {
  return fs.readFileSync(path.join(root, file), 'utf8');
}

const html = Object.fromEntries(files.map((file) => [file, read(file)]));

for (const [file, source] of Object.entries(html)) {
  const ids = [...source.matchAll(/id="([^"]+)"/g)].map((match) => match[1]);
  if (new Set(ids).size !== ids.length) failures.push(`${file}: 存在重复 ID`);

  if (!/<html lang="zh-CN">/.test(source)) failures.push(`${file}: 缺少 zh-CN 语言声明`);
  if (!/<meta charset="UTF-8">/.test(source)) failures.push(`${file}: 缺少字符集声明`);
  if (!/name="viewport"/.test(source)) failures.push(`${file}: 缺少视口声明`);
}

const index = html['index.html'];
if (!/<title>一只落殇<\/title>/.test(index)) failures.push('index.html: 首页标题不符合锁定口径');
if (!/href="#main-content"/.test(index)) failures.push('index.html: 缺少跳转到主内容的无障碍链接');
if (/<main[^>]*id="main-content"/.test(index) === false) failures.push('index.html: 主内容区域缺少 main-content ID');
if (!/id="email-feedback"[^>]*aria-live="polite"/.test(index)) failures.push('index.html: 邮箱复制反馈缺少 aria-live 区域');

for (const meta of ['canonical', 'og:title', 'og:description', 'og:image', 'twitter:card', 'twitter:image:alt']) {
  if (!index.includes(meta)) failures.push(`index.html: 缺少 SEO 元信息 ${meta}`);
}

const jsonBlocks = [...index.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
if (!jsonBlocks.length) failures.push('index.html: 缺少结构化数据');
for (const block of jsonBlocks) {
  try {
    const data = JSON.parse(block[1]);
    const person = data['@graph']?.find((entry) => entry['@type'] === 'Person');
    if (!person || person.name !== '一只落殇') failures.push('index.html: Person 结构化数据名称不符合锁定口径');
    if (!Array.isArray(person?.sameAs) || person.sameAs.length === 0) failures.push('index.html: Person 缺少 sameAs 公开链接');
    if (!Array.isArray(person?.knowsAbout) || person.knowsAbout.length === 0) failures.push('index.html: Person 缺少 knowsAbout 字段');
  } catch (error) {
    failures.push(`index.html: 结构化数据 JSON 解析失败：${error.message}`);
  }
}

for (const canvas of [...index.matchAll(/<canvas[^>]*>/g)].map((match) => match[0])) {
  if (!canvas.includes('aria-hidden="true"')) failures.push('index.html: 画布缺少 aria-hidden');
}

const notFound = html['404.html'];
if (!/name="robots" content="noindex,follow"/.test(notFound)) failures.push('404.html: 404 页面缺少 noindex 声明');
if (!/rel="canonical"/.test(notFound)) failures.push('404.html: 缺少 canonical 链接');
for (const meta of ['og:title', 'og:description', 'og:image', 'twitter:card', 'twitter:image:alt']) {
  if (!notFound.includes(meta)) failures.push(`404.html: 缺少分享元信息 ${meta}`);
}
if (!/rel="manifest"/.test(notFound)) failures.push('404.html: 缺少 PWA Manifest 链接');
if (!/rel="icon"/.test(notFound)) failures.push('404.html: 缺少站点图标链接');
if (!/href="#main-content"/.test(notFound)) failures.push('404.html: 缺少跳转到主内容的无障碍链接');
if (!/<main[^>]*id="main-content"/.test(notFound)) failures.push('404.html: 主内容区域缺少 main-content ID');
for (const canvas of [...notFound.matchAll(/<canvas[^>]*>/g)].map((match) => match[0])) {
  if (!canvas.includes('aria-hidden="true"')) failures.push('404.html: 动画画布缺少 aria-hidden');
}

const interactiveElements = [
  ...index.matchAll(/<a[^>]*>[\s\S]*?<\/a>/g),
  ...index.matchAll(/<button[^>]*>[\s\S]*?<\/button>/g),
].map((match) => match[0]);
for (const element of interactiveElements) {
  const text = element.replace(/<[^>]+>/g, '').trim();
  const hasLabel = /aria-label=/.test(element) || text.length > 0;
  if (!hasLabel) failures.push(`index.html: 交互元素缺少可访问名称：${element}`);
}

if (failures.length) {
  console.error('\nHTML 校验失败：\n' + failures.join('\n'));
  process.exit(1);
}

console.log('HTML structure and accessibility checks passed.');
