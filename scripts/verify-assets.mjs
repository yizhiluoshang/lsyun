import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const htmlFiles = ['index.html', '404.html'];
const missing = [];

function localPath(ref) {
  if (!ref || /^(https?:|mailto:|tel:|data:|#)/.test(ref)) return null;
  const clean = ref.split('?')[0].split('#')[0].replace(/^\.\//, '');
  if (!clean || clean.startsWith('/')) return null;
  return decodeURIComponent(clean);
}

for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
  for (const ref of refs) {
    const target = localPath(ref);
    if (target && !fs.existsSync(path.join(root, target))) missing.push(`${file}: ${ref}`);
  }
}

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
const manifestImages = [
  ...(manifest.icons || []),
  ...(manifest.shortcuts || []).flatMap((shortcut) => shortcut.icons || []),
  ...(manifest.screenshots || [])
];
for (const image of manifestImages) {
  if (!fs.existsSync(path.join(root, image.src))) missing.push(`manifest: ${image.src}`);
}

const swSource = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const shell = [...swSource.matchAll(/'\.\/([^']+)'/g)].map((match) => match[1]);
for (const file of shell) {
  if (!fs.existsSync(path.join(root, file))) missing.push(`sw.js: ${file}`);
}

if (missing.length) {
  console.error('Missing assets:\n' + missing.join('\n'));
  process.exit(1);
}

console.log('All local assets are present.');
