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
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) failures.push(`${file}: invalid mailto link: ${ref}`);
      continue;
    }

    if (/^https?:/i.test(ref)) {
      try {
        new URL(ref);
      } catch {
        failures.push(`${file}: invalid external link: ${ref}`);
      }
      continue;
    }

    const target = localPath(ref);
    if (target && !fs.existsSync(path.join(root, target))) failures.push(`${file}: missing local link resource: ${ref}`);

    const fragment = ref.includes('#') ? ref.split('#')[1] : '';
    if (fragment && !source.includes(`id="${fragment}"`)) failures.push(`${file}: missing anchor target: #${fragment}`);
  }
}

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
for (const shortcut of manifest.shortcuts || []) {
  let url;
  try {
    url = new URL(shortcut.url, 'https://www.yizhiluoshang.cn/');
  } catch {
    failures.push(`manifest: invalid shortcut URL: ${shortcut.url}`);
    continue;
  }
  const target = localPath(url.pathname);
  if (target && !fs.existsSync(path.join(root, target))) failures.push(`manifest: missing shortcut resource: ${shortcut.url}`);
}

for (const image of [...(manifest.icons || []), ...(manifest.screenshots || [])]) {
  const target = localPath(image.src);
  if (target && !fs.existsSync(path.join(root, target))) failures.push(`manifest: missing image resource: ${image.src}`);
}

if (failures.length) {
  console.error('\nLink check failed:\n' + failures.join('\n'));
  process.exit(1);
}

console.log('Internal and manifest link checks passed.');
