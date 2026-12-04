import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const failures = [];
const files = ['index.html', '404.html'];

function localPath(ref) {
  if (!ref || /^(mailto:|tel:|data:|blob:)/.test(ref)) return null;
  const clean = ref.split('?')[0].split('#')[0].replace(/^\.\//, '');
  if (!clean || clean.startsWith('/') || /^https?:/i.test(clean)) return null;
  return decodeURIComponent(clean);
}

for (const file of files) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const refs = [...source.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1]);

  for (const ref of refs) {
    if (/^mailto:/i.test(ref)) {
      const address = ref.slice(7);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) failures.push(`${file}: 邮箱链接无效：${ref}`);
      continue;
    }

    if (/^https?:/i.test(ref)) {
      try {
        new URL(ref);
      } catch {
        failures.push(`${file}: 外链无效：${ref}`);
      }
      continue;
    }

    const target = localPath(ref);
    if (target && !fs.existsSync(path.join(root, target))) failures.push(`${file}: 缺少本地链接资源：${ref}`);

    const fragment = ref.includes('#') ? ref.split('#')[1] : '';
    if (fragment && !source.includes(`id="${fragment}"`)) failures.push(`${file}: 页面内锚点不存在：#${fragment}`);
  }
}

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
for (const shortcut of manifest.shortcuts || []) {
  let url;
  try {
    url = new URL(shortcut.url, 'https://www.yizhiluoshang.cn/');
  } catch {
    failures.push(`manifest: 快捷方式 URL 无效：${shortcut.url}`);
    continue;
  }
  const target = localPath(url.pathname);
  if (target && !fs.existsSync(path.join(root, target))) failures.push(`manifest: 快捷方式缺少资源：${shortcut.url}`);
}

for (const image of [...(manifest.icons || []), ...(manifest.screenshots || [])]) {
  const target = localPath(image.src);
  if (target && !fs.existsSync(path.join(root, target))) failures.push(`manifest: 缺少图片资源：${image.src}`);
}

if (failures.length) {
  console.error('\n链接校验失败：\n' + failures.join('\n'));
  process.exit(1);
}

console.log('Internal and manifest link checks passed.');
