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
  if (new Set(ids).size !== ids.length) failures.push(`${file}: duplicate ID`);

  if (!/<html lang="zh-CN">/.test(source)) failures.push(`${file}: missing zh-CN language declaration`);
  if (!/<meta charset="UTF-8">/.test(source)) failures.push(`${file}: missing charset declaration`);
  if (!/name="viewport"/.test(source)) failures.push(`${file}: missing viewport declaration`);
}

const index = html['index.html'];
if (!/<title>一只落殇<\/title>/.test(index)) failures.push('index.html: locked home title does not match');
if (!/id="email-feedback"[^>]*aria-live="polite"/.test(index)) failures.push('index.html: email copy feedback aria-live region is missing');

for (const meta of ['canonical', 'og:title', 'og:image', 'twitter:card']) {
  if (!index.includes(meta)) failures.push(`index.html: missing SEO metadata ${meta}`);
}

const jsonBlocks = [...index.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
if (!jsonBlocks.length) failures.push('index.html: structured data is missing');
for (const block of jsonBlocks) {
  try {
    const data = JSON.parse(block[1]);
    const person = data['@graph']?.find((entry) => entry['@type'] === 'Person');
    if (!person || person.name !== '一只落殇') failures.push('index.html: Person structured data name does not match the locked value');

  } catch (error) {
    failures.push(`index.html: structured data JSON parse failed: ${error.message}`);
  }
}

for (const canvas of [...index.matchAll(/<canvas[^>]*>/g)].map((match) => match[0])) {
  if (!canvas.includes('aria-hidden="true"')) failures.push('index.html: canvas is missing aria-hidden');
}

const notFound = html['404.html'];
if (!/name="robots" content="noindex,follow"/.test(notFound)) failures.push('404.html: 404 page is missing the noindex declaration');
if (!/rel="canonical"/.test(notFound)) failures.push('404.html: canonical link is missing');
for (const meta of ['og:title', 'og:image', 'twitter:card']) {
  if (!notFound.includes(meta)) failures.push(`404.html: missing share metadata ${meta}`);
}
if (!/rel="manifest"/.test(notFound)) failures.push('404.html: PWA Manifest link is missing');
if (!/rel="icon"/.test(notFound)) failures.push('404.html: site icon link is missing');
for (const canvas of [...notFound.matchAll(/<canvas[^>]*>/g)].map((match) => match[0])) {
  if (!canvas.includes('aria-hidden="true"')) failures.push('404.html: animation canvas is missing aria-hidden');
}

const interactiveElements = [
  ...index.matchAll(/<a[^>]*>[\s\S]*?<\/a>/g),
  ...index.matchAll(/<button[^>]*>[\s\S]*?<\/button>/g),
].map((match) => match[0]);
for (const element of interactiveElements) {
  const text = element.replace(/<[^>]+>/g, '').trim();
  const hasLabel = /aria-label=/.test(element) || text.length > 0;
  if (!hasLabel) failures.push(`index.html: interactive element missing accessible name: ${element}`);
}

if (failures.length) {
  console.error('\nHTML check failed:\n' + failures.join('\n'));
  process.exit(1);
}

console.log('HTML structure and accessibility checks passed.');
