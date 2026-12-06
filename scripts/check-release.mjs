import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const failures = [];
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const pkg = JSON.parse(read('package.json'));
const sw = read('sw.js');
const changelog = read('CHANGELOG.md');

if (!pkg.engines?.node) failures.push('package.json: missing Node.js engines declaration');
else if (!/^>=22(\.\d+)*$/.test(pkg.engines.node)) failures.push('package.json: Node engines must stay on the Node 22 compatible range');

const nvmrc = fs.existsSync(path.join(root, '.nvmrc')) ? read('.nvmrc').trim() : '';
if (nvmrc !== '22') failures.push('.nvmrc: Node 22 must be declared');

const cacheName = sw.match(/const CACHE_NAME = '([^']+)'/)[1];
if (!/^lsyun-shell-v56$/.test(cacheName)) failures.push(`sw.js: cache name must be lsyun-shell-v56, current ${cacheName}`);
if (!changelog.includes('lsyun-shell-v56')) failures.push('CHANGELOG.md: v56 cache upgrade entry is missing');

if (failures.length) {
  console.error('\nRelease consistency check failed:\n' + failures.join('\n'));
  process.exit(1);
}

console.log('Release metadata, runtime version and cache consistency passed.');
